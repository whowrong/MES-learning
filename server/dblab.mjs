#!/usr/bin/env node
// dblab.mjs — 数据库实操营服务端执行器（由 pb_hooks 经 $os.cmd 调用）
// 输入: argv[2] = JSON 字符串  输出: stdout 单行 JSON，永远 exit 0（错误也在 JSON 里）
// 支持: builtin(node:sqlite 内置练习库) / mysql(mysql2) / tidb(mysql2 + TLS，端口 4000) / sqlserver(mssql) / postgres(pg)
// 凭据文件: LAB_DATA/db-connections.json —— 明文只落此文件（仓库外，chmod 600），列表/回显一律脱敏
import { DatabaseSync } from "node:sqlite"
import fs from "node:fs"
import path from "node:path"
import { seedPracticeDb } from "./seed-practice-db.mjs"
import { asciiSafeJson } from "./asciiJson.mjs"

const LAB_DATA = process.env.MES_LAB_DATA || "/workspace/pocketbase-bin/lab-data"
const CONN_FILE = path.join(LAB_DATA, "db-connections.json")
const PRACTICE_DB = path.join(LAB_DATA, "practice.db")
const MAX_ROWS = 500 // 结果集截断上限（防打爆前端）
const TIMEOUT_MS = 20000

function out(obj) {
  process.stdout.write(asciiSafeJson(obj))
  process.exit(0)
}

function fail(error, native) {
  out({ ok: false, error, native: native ? String(native).slice(0, 2000) : undefined })
}

// ---------- 凭据存取（本进程内完成，明文凭据永不出现在输出里） ----------
const STORE_VERSION = 2
function readConnStore() {
  try { return JSON.parse(fs.readFileSync(CONN_FILE, "utf8")) } catch { return {} }
}
function writeConnStore(store) {
  fs.mkdirSync(LAB_DATA, { recursive: true })
  fs.writeFileSync(CONN_FILE, JSON.stringify(store, null, 2), { mode: 0o600 })
  try { fs.chmodSync(CONN_FILE, 0o600) } catch {}
}
function hasEntries(value) {
  return value && typeof value === "object" && !Array.isArray(value) && Object.keys(value).length > 0
}
function loadConns(ownerId, migrateLegacy = false) {
  const raw = readConnStore()
  const owner = String(ownerId || "")
  if (!owner) return {}
  if (raw?.version === STORE_VERSION && raw.owners && typeof raw.owners === "object") {
    const store = { version: STORE_VERSION, owners: raw.owners, legacyUnassigned: raw.legacyUnassigned || {} }
    if (migrateLegacy && Object.keys(store.owners).length === 0 && hasEntries(store.legacyUnassigned)) {
      store.owners[owner] = store.legacyUnassigned
      store.legacyUnassigned = {}
      writeConnStore(store)
    }
    return store.owners[owner] || {}
  }
  if (!hasEntries(raw)) return {}
  if (migrateLegacy) {
    writeConnStore({ version: STORE_VERSION, owners: { [owner]: raw }, legacyUnassigned: {} })
    return raw
  }
  return {}
}
function saveConns(ownerId, map, migrateLegacy = false) {
  const owner = String(ownerId || "")
  if (!owner) throw new Error("authenticated MES account required")
  const raw = readConnStore()
  let store
  if (raw?.version === STORE_VERSION && raw.owners && typeof raw.owners === "object") {
    store = { version: STORE_VERSION, owners: raw.owners, legacyUnassigned: raw.legacyUnassigned || {} }
  } else if (hasEntries(raw)) {
    store = migrateLegacy
      ? { version: STORE_VERSION, owners: { [owner]: raw }, legacyUnassigned: {} }
      : { version: STORE_VERSION, owners: {}, legacyUnassigned: raw }
  } else {
    store = { version: STORE_VERSION, owners: {}, legacyUnassigned: {} }
  }
  if (migrateLegacy && Object.keys(store.owners).length === 0 && hasEntries(store.legacyUnassigned)) {
    store.owners[owner] = store.legacyUnassigned
    store.legacyUnassigned = {}
  }
  store.owners[owner] = map
  writeConnStore(store)
}
function maskConn(c) {
  return {
    id: c.id,
    label: c.label,
    type: c.type,
    host: c.host,
    port: c.port,
    database: c.database,
    username: c.username,
    // 密码/私钥永不回传，只告诉前端"已存"
    hasSecret: Boolean(c.password || c.privateKey),
    createdAt: c.createdAt,
  }
}

// ---------- SQL 拆分（朴素按分号，练习场景够用；字符串字面量里的分号是已知限制） ----------
function splitStatements(sql) {
  return sql
    .split(";")
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
}

// 剥掉注释再判定语句类型——编辑器里常带 "-- 提示：…" 起始注释行，
// 不剥会把 SELECT 误判成非查询走 run() 分支（v1.14.1 修复：月会拷问任务返回"影响 0 行"）
function stripSqlComments(sql) {
  return sql.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/--[^\n]*/g, " ")
}
function isQueryLike(stmt) {
  return /^\s*(select|with|show|describe|desc|explain|pragma)\b/i.test(stripSqlComments(stmt))
}

function truncateRows(rows) {
  const arr = Array.isArray(rows) ? rows : []
  return { rows: arr.slice(0, MAX_ROWS), truncated: arr.length > MAX_ROWS, total: arr.length }
}

// ---------- 内置练习库（SQLite） ----------
function ensurePracticeDb() {
  fs.mkdirSync(LAB_DATA, { recursive: true })
  if (fs.existsSync(PRACTICE_DB)) return

  // 作业通道会为并发请求派生多个 Node 进程；首次访问时必须跨进程串行建库。
  // 否则两个进程可能同时执行种子脚本，SQLite 会报 database is locked。
  const lockFile = `${PRACTICE_DB}.init.lock`
  const deadline = Date.now() + 20000
  let lockFd = null
  const pause = new Int32Array(new SharedArrayBuffer(4))
  while (!fs.existsSync(PRACTICE_DB)) {
    try {
      lockFd = fs.openSync(lockFile, "wx", 0o600)
      fs.writeSync(lockFd, String(process.pid))
      break
    } catch (e) {
      if (e?.code !== "EEXIST") throw e

      // 上次若在初始化中途崩溃，允许后来者清掉已死亡进程留下的锁。
      try {
        const ownerPid = Number(fs.readFileSync(lockFile, "utf8").trim())
        if (Number.isSafeInteger(ownerPid) && ownerPid > 0) {
          try {
            process.kill(ownerPid, 0)
          } catch (probeError) {
            if (probeError?.code === "ESRCH") fs.unlinkSync(lockFile)
          }
        } else if (Date.now() - fs.statSync(lockFile).mtimeMs > 5000) {
          fs.unlinkSync(lockFile)
        }
      } catch (lockError) {
        if (lockError?.code !== "ENOENT") throw lockError
      }
      if (Date.now() >= deadline) throw new Error("等待内置练习库初始化超时")
      Atomics.wait(pause, 0, 0, 20)
    }
  }

  // 另一进程已建好数据库，不再持锁。
  if (lockFd === null) return
  let tempDir = ""
  try {
    if (!fs.existsSync(PRACTICE_DB)) {
      tempDir = fs.mkdtempSync(path.join(LAB_DATA, ".practice-init-"))
      const tempDb = path.join(tempDir, "practice.db")
      seedPracticeDb(tempDb)
      // 临时库和目标库在同一文件系统；rename 原子发布完整数据库。
      fs.renameSync(tempDb, PRACTICE_DB)
    }
  } finally {
    if (tempDir) fs.rmSync(tempDir, { recursive: true, force: true })
    fs.closeSync(lockFd)
    try {
      fs.unlinkSync(lockFile)
    } catch {
      // 若锁已被清理，交给后续请求即可
    }
  }
}

function execBuiltin(statements) {
  ensurePracticeDb()
  const db = new DatabaseSync(PRACTICE_DB)
  try {
    let lastResult = null
    let affectedTotal = 0
    for (const stmt of statements) {
      const s = db.prepare(stmt)
      if (isQueryLike(stmt)) {
        const rows = s.all()
        const columns = rows.length > 0 ? Object.keys(rows[0]) : inferColumnsFromSql(stmt)
        lastResult = { columns, ...truncateRows(rows.map((r) => columns.map((c) => normalize(r[c])))) }
      } else {
        const info = s.run()
        affectedTotal += Number(info.changes ?? 0)
        lastResult = { columns: [], rows: [], affectedRows: Number(info.changes ?? 0) }
      }
    }
    return { ok: true, ...lastResult, affectedRows: affectedTotal || lastResult?.affectedRows }
  } finally {
    db.close()
  }
}

function inferColumnsFromSql() {
  return []
}
function normalize(v) {
  if (v === null || v === undefined) return null
  if (typeof v === "bigint") return Number(v)
  if (v instanceof Uint8Array) return `[BLOB ${v.length} bytes]`
  return v
}

// ---------- MySQL / MariaDB / TiDB ----------
// TiDB 走 MySQL 协议：TiDB Cloud（含免费 Starter 档）强制 TLS，端口 4000，
// 用户名必须带实例前缀（<prefix>.root）。本站直连时用系统默认 CA 校验
// （TiDB Cloud 用公开 CA，无需自备证书文件）。
async function execMysql(conn, statements, action) {
  const isTidb = conn.type === "tidb"
  const mysql = await import("mysql2/promise")
  const c = await mysql.createConnection({
    host: conn.host,
    port: Number(conn.port || (isTidb ? 4000 : 3306)),
    // TiDB Cloud 只接受 TLS 连接；自建 MySQL 不开 TLS，走原有逻辑
    ...(isTidb ? { ssl: { minVersion: "TLSv1.2", rejectUnauthorized: true } } : {}),
    user: conn.username,
    password: conn.password,
    database: conn.database,
    // 显式声明 utf8mb4：否则连接字符集可能落到 latin1，中文字面量与库里的中文值
    // 比较不上（'已完成' 这类 IN 列表会静默少算），演练题的判分就会失真。
    charset: "utf8mb4",
    multipleStatements: true,
    connectTimeout: TIMEOUT_MS,
  })
  try {
    if (action === "test") {
      await c.query("SELECT 1")
      return { ok: true, message: "连接成功" }
    }
    const sql = statements.join("; ")
    const [result, fields] = await c.query(sql)
    if (Array.isArray(result) && Array.isArray(result[0]) && result[0] && "affectedRows" in (result[0] ?? {})) {
      // 多语句返回数组
      const last = result[result.length - 1]
      if (Array.isArray(last)) {
        const columns = last.length ? Object.keys(last[0]) : []
        return { ok: true, columns, ...truncateRows(last.map((r) => columns.map((c2) => normalize(r[c2])))) }
      }
      return { ok: true, columns: [], rows: [], affectedRows: last.affectedRows }
    }
    if (Array.isArray(result)) {
      const columns = fields?.map((f) => f.name) ?? (result.length ? Object.keys(result[0]) : [])
      return { ok: true, columns, ...truncateRows(result.map((r) => columns.map((c2) => normalize(r[c2])))) }
    }
    return { ok: true, columns: [], rows: [], affectedRows: result.affectedRows }
  } finally {
    await c.end().catch(() => {})
  }
}

// ---------- PostgreSQL ----------
async function execPg(conn, statements, action) {
  const pg = await import("pg")
  const c = new pg.Client({
    host: conn.host,
    port: Number(conn.port || 5432),
    user: conn.username,
    password: conn.password,
    database: conn.database,
    connectionTimeoutMillis: TIMEOUT_MS,
    statement_timeout: TIMEOUT_MS,
  })
  await c.connect()
  try {
    if (action === "test") {
      await c.query("SELECT 1")
      return { ok: true, message: "连接成功" }
    }
    const res = await c.query(statements.join("; "))
    const columns = res.fields?.map((f) => f.name) ?? []
    return { ok: true, columns, ...truncateRows((res.rows ?? []).map((r) => columns.map((c2) => normalize(r[c2])))), affectedRows: res.rowCount ?? undefined }
  } finally {
    await c.end().catch(() => {})
  }
}

// ---------- SQL Server ----------
async function execMssql(conn, statements, action) {
  // mssql 是 CommonJS 包：动态 import 拿到的是模块命名空间，connect 在 .default 上。
  // 直接用命名空间会报 "mssql.connect is not a function"。
  const mssqlMod = await import("mssql")
  const mssql = (mssqlMod.default ?? mssqlMod)
  const pool = await mssql.connect({
    server: conn.host,
    port: Number(conn.port || 1433),
    user: conn.username,
    password: conn.password,
    database: conn.database,
    options: { encrypt: false, trustServerCertificate: true },
    connectionTimeout: TIMEOUT_MS,
    requestTimeout: TIMEOUT_MS,
  })
  try {
    if (action === "test") {
      await pool.request().query("SELECT 1 AS ok")
      return { ok: true, message: "连接成功" }
    }
    const res = await pool.request().batch(statements.join("; "))
    const columns = res.recordset?.columns ? Object.keys(res.recordset.columns) : res.recordset?.[0] ? Object.keys(res.recordset[0]) : []
    return {
      ok: true,
      columns,
      ...truncateRows((res.recordset ?? []).map((r) => columns.map((c2) => normalize(r[c2])))),
      affectedRows: Array.isArray(res.rowsAffected) ? res.rowsAffected.reduce((a, b) => a + b, 0) : res.rowsAffected,
    }
  } finally {
    await pool.close().catch(() => {})
  }
}

// ---------- 主入口 ----------
/**
 * 请求体来源：argv[2] 直接给 JSON，或以 @ 开头时从文件读（作业通道用文件传参，
 * 避免口令出现在进程命令行里）。
 */
function readRequestJson() {
  const arg = process.argv[2] ?? ""
  if (arg.startsWith("@")) {
    try {
      return fs.readFileSync(arg.slice(1), "utf8")
    } catch {
      return ""
    }
  }
  return arg
}

async function main() {
  let req
  try {
    req = JSON.parse(readRequestJson() || "{}")
  } catch (e) {
    return fail("请求解析失败", e)
  }
  const { action } = req

  try {
    const ownerId = String(req.ownerId || "")
    const migrateLegacy = req.migrateLegacy === true
    if (["list", "save", "delete", "test", "exec"].includes(action) && !ownerId) {
      return fail("MES account scope is required")
    }
    if (action === "list") {
      return out({ ok: true, connections: Object.values(loadConns(ownerId, migrateLegacy)).map(maskConn) })
    }
    if (action === "save") {
      const c = req.connection || {}
      if (!c.label || !c.type) return fail("缺少连接名称或类型")
      const map = loadConns(ownerId, migrateLegacy)
      const id = c.id || "db-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
      const prev = map[id]
      map[id] = {
        id,
        label: String(c.label).slice(0, 60),
        type: ["mysql", "tidb", "sqlserver", "postgres"].includes(c.type) ? c.type : "mysql",
        host: String(c.host || "").slice(0, 200),
        port: Number(c.port) || undefined,
        database: String(c.database || "").slice(0, 100),
        username: String(c.username || "").slice(0, 100),
        // 编辑时不传密码 = 保留原密码
        password: c.password !== undefined && c.password !== "" ? String(c.password) : prev?.password ?? "",
        createdAt: prev?.createdAt || new Date().toISOString(),
      }
      saveConns(ownerId, map, migrateLegacy)
      return out({ ok: true, connection: maskConn(map[id]) })
    }
    if (action === "delete") {
      const map = loadConns(ownerId, migrateLegacy)
      delete map[req.id]
      saveConns(ownerId, map, migrateLegacy)
      return out({ ok: true })
    }
    if (action === "reset-builtin") {
      fs.mkdirSync(LAB_DATA, { recursive: true })
      seedPracticeDb(PRACTICE_DB)
      return out({ ok: true, message: "练习库已重置为初始状态" })
    }

    // test / exec：解析连接
    let conn = { type: "builtin" }
    if (req.connectionId && req.connectionId !== "builtin") {
      const found = loadConns(ownerId, migrateLegacy)[req.connectionId]
      if (!found) return fail("连接不存在或已删除")
      conn = found
    } else if (req.connection) {
      conn = { ...req.connection } // 未保存直接测试
    }

    if (action === "test" || action === "exec") {
      const statements = action === "exec" ? splitStatements(String(req.sql || "")) : []
      if (action === "exec" && statements.length === 0) return fail("SQL 为空")
      let r
      if (conn.type === "builtin") {
        if (action === "test") {
          ensurePracticeDb()
          r = { ok: true, message: "内置练习库就绪" }
        } else {
          r = execBuiltin(statements)
        }
      } else if (conn.type === "mysql" || conn.type === "tidb") {
        r = await execMysql(conn, statements, action)
      } else if (conn.type === "postgres") {
        r = await execPg(conn, statements, action)
      } else if (conn.type === "sqlserver") {
        r = await execMssql(conn, statements, action)
      } else {
        return fail("不支持的数据库类型: " + conn.type)
      }
      return out(r)
    }
    return fail("未知 action: " + action)
  } catch (e) {
    // 驱动原生错误原样带给前端（这是学习的一部分：看懂数据库报错）
    const msg = e?.message || String(e)
    return fail(translateDbError(msg), msg)
  }
}

function translateDbError(msg) {
  const m = String(msg)
  if (/certificate|self signed|unable to verify|SSL routines|handshake failure|ERR_TLS|does not support secure connection/i.test(m)) return "TLS 握手失败：TiDB Cloud 强制 TLS 连接——确认连接类型选了 TiDB（端口 4000）、主机名按控制台 Connect 对话框填写；自建 MySQL 请改用 MySQL 类型"
  if (/ECONNREFUSED/i.test(m)) return "连接被拒绝：检查主机、端口，以及数据库是否允许外网访问"
  if (/ETIMEDOUT|ESOCKETTIMEDOUT|timeout/i.test(m)) return "连接超时：网络不通或防火墙/安全组未放行该端口"
  if (/ENOTFOUND|getaddrinfo/i.test(m)) return "主机名解析失败：检查主机地址拼写"
  if (/Access denied|password authentication failed|Login failed/i.test(m)) return "认证失败：账号或密码错误"
  if (/ER_NO_SUCH_TABLE|does not exist|Invalid object name/i.test(m)) return "表或库不存在：" + m
  return m.slice(0, 300)
}

main()
