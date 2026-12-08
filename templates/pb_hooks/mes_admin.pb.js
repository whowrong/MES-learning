/// <reference path="../pb_data/types.d.ts" />
// pb_hooks/mes_admin.pb.js — 后台管理接口（2026-12-08）。
//
// 管理员 = mes_users 记录 id 为 5aipu96dx5kooxu（monika）或 982plwg0mksh3cz
// （marin-dev）。所有管理接口在服务端逐一校验 e.auth（id 与集合均为 mes_users），
// 非管理员一律 401/403；前端守卫只做体验，不作为安全依据。
// 注册后新账号默认不是管理员，永远进不了后台。
//
// ⚠️ PB hooks 约定：每个 routerAdd 处理器是独立作用域，看不到本文件顶层
// 函数/变量（见 lab_proxy.pb.js 同款说明）。因此每个处理器内各自内联
// 管理员 id 常量与审计日志小工具，不要抽公共函数到顶层；requireAdmin
// 作为中间件传给 routerAdd（注册时引用，不在处理器内调用）。
//
// 审计日志：admin_logs 集合（规则全 null，仅 hook 写）：actor / actor_name /
// action / target / detail / created。所有管理操作服务端记一笔，密码值永不
// 记入日志。开发账号密码存在 admin_secrets 集合（规则全 null），仅本文件的
// 账号列表接口向管理员返回，永不记入日志。

onBootstrap(function (e) {
  e.next()
  var DEFS = [
    {
      name: "admin_logs",
      fields: [
        { name: "actor", type: "text", required: true, max: 15 },
        { name: "actor_name", type: "text", max: 64 },
        { name: "action", type: "text", required: true, max: 64 },
        { name: "target", type: "text", max: 200 },
        { name: "detail", type: "text", max: 2000 },
        { name: "created", type: "autodate", system: true, onCreate: true, onUpdate: false },
        { name: "updated", type: "autodate", system: true, onCreate: true, onUpdate: true },
      ],
    },
    {
      name: "admin_secrets",
      fields: [
        { name: "name", type: "text", required: true, max: 64 },
        { name: "value", type: "text", max: 500 },
        { name: "created", type: "autodate", system: true, onCreate: true, onUpdate: false },
        { name: "updated", type: "autodate", system: true, onCreate: true, onUpdate: true },
      ],
    },
  ]
  for (var i = 0; i < DEFS.length; i++) {
    try {
      var existing = null
      try { existing = $app.findCollectionByNameOrId(DEFS[i].name) } catch (_) { existing = null }
      if (existing) continue
      var col = new Collection({
        type: "base",
        name: DEFS[i].name,
        listRule: null, viewRule: null, createRule: null, updateRule: null, deleteRule: null,
        fields: DEFS[i].fields,
      })
      $app.save(col)
      try { $app.logger().info("mes_admin collection created: " + DEFS[i].name) } catch (_) {}
    } catch (err) {
      try { $app.logger().error("mes_admin bootstrap " + DEFS[i].name + ": " + String(err && err.message || err)) } catch (_) {}
    }
  }
})

// 仅 monika（5aipu96dx5kooxu）与 marin-dev（982plwg0mksh3cz）可进后台。
function requireAdmin(e) {
  if (!e.auth) throw new UnauthorizedError("Authentication required")
  if (e.auth.isSuperuser() || e.auth.collection().name !== "mes_users") {
    throw new ForbiddenError("Admin account required")
  }
  var id = String(e.auth.id)
  if (id !== "5aipu96dx5kooxu" && id !== "982plwg0mksh3cz") {
    throw new ForbiddenError("Admin account required")
  }
  return e.next()
}

// ---------------------------------------------------------------------------
// 系统总览：计数
// ---------------------------------------------------------------------------
routerAdd("GET", "/api/admin/overview", function (e) {
  try {
    var users = $app.findCollectionByNameOrId("mes_users")
    var accounts = $app.countRecords(users)
    var pending = 0
    try { pending = $app.findRecordsByFilter(users, "verified = false", "-created", 100, 0).length } catch (_) {}
    var progress = 0
    try { progress = $app.countRecords($app.findCollectionByNameOrId("player_progress")) } catch (_) {}
    var feedback = 0
    try { feedback = $app.countRecords($app.findCollectionByNameOrId("site_feedback")) } catch (_) {}
    var logs = 0
    try { logs = $app.countRecords($app.findCollectionByNameOrId("admin_logs")) } catch (_) {}
    return e.json(200, { accounts: accounts, pendingRegistrations: pending, progressRecords: progress, feedback: feedback, logs: logs })
  } catch (err) {
    return e.json(500, { error: "overview_failed", message: String(err && err.message || err) })
  }
}, requireAdmin)

// ---------------------------------------------------------------------------
// 账号管理：列表（marin-dev 置顶，并向管理员展示其密码）
// ---------------------------------------------------------------------------
routerAdd("GET", "/api/admin/accounts", function (e) {
  try {
    var users = $app.findCollectionByNameOrId("mes_users")
    var recs = $app.findRecordsByFilter(users, "", "username", 100, 0)
    var devPassword = null
    try {
      var secCol = $app.findCollectionByNameOrId("admin_secrets")
      var secRecs = $app.findRecordsByFilter(secCol, "name = 'marin-dev-password'", "-created", 1, 0)
      if (secRecs.length > 0) devPassword = String(secRecs[0].get("value") || "")
    } catch (_) {}
    var items = []
    for (var i = 0; i < recs.length; i++) {
      items.push({
        id: String(recs[i].id),
        username: String(recs[i].get("username") || ""),
        email: String(recs[i].get("email") || ""),
        verified: !!recs[i].get("verified"),
        created: String(recs[i].get("created") || ""),
      })
    }
    // marin-dev 置顶，其余按用户名排序。
    items.sort(function (a, b) {
      if (a.id === "982plwg0mksh3cz") return -1
      if (b.id === "982plwg0mksh3cz") return 1
      return a.username < b.username ? -1 : (a.username > b.username ? 1 : 0)
    })
    return e.json(200, { items: items, devPassword: devPassword })
  } catch (err) {
    return e.json(500, { error: "accounts_failed", message: String(err && err.message || err) })
  }
}, requireAdmin)

// ---------------------------------------------------------------------------
// 注册审核：批准（verified=true）
// ---------------------------------------------------------------------------
routerAdd("POST", "/api/admin/accounts/{id}/approve", function (e) {
  function auditLog(action, target, detail) {
    try {
      var lc = $app.findCollectionByNameOrId("admin_logs")
      var lr = new Record(lc)
      lr.set("actor", String(e.auth.id))
      lr.set("actor_name", String(e.auth.get("username") || ""))
      lr.set("action", action)
      lr.set("target", target || "")
      lr.set("detail", detail || "")
      $app.save(lr)
    } catch (_) {}
  }
  try {
    var users = $app.findCollectionByNameOrId("mes_users")
    var rec = null
    try { rec = $app.findRecordById(users, e.request.pathValue("id")) } catch (_) { rec = null }
    if (!rec) return e.json(404, { error: "account_not_found", message: "账号不存在。" })
    var username = String(rec.get("username") || "")
    if (!rec.get("verified")) {
      rec.set("verified", true)
      $app.save(rec)
    }
    auditLog("registration.approve", String(rec.id), "批准注册申请：" + username)
    return e.json(200, { ok: true, id: String(rec.id), username: username, verified: true })
  } catch (err) {
    return e.json(500, { error: "approve_failed", message: String(err && err.message || err) })
  }
}, requireAdmin)

// ---------------------------------------------------------------------------
// 注册审核：拒绝（删除记录）。管理员账号不可删。
// ---------------------------------------------------------------------------
routerAdd("POST", "/api/admin/accounts/{id}/reject", function (e) {
  function auditLog(action, target, detail) {
    try {
      var lc = $app.findCollectionByNameOrId("admin_logs")
      var lr = new Record(lc)
      lr.set("actor", String(e.auth.id))
      lr.set("actor_name", String(e.auth.get("username") || ""))
      lr.set("action", action)
      lr.set("target", target || "")
      lr.set("detail", detail || "")
      $app.save(lr)
    } catch (_) {}
  }
  try {
    var targetId = String(e.request.pathValue("id"))
    if (targetId === "5aipu96dx5kooxu" || targetId === "982plwg0mksh3cz") {
      return e.json(403, { error: "forbidden", message: "管理员账号不可删除。" })
    }
    var users = $app.findCollectionByNameOrId("mes_users")
    var rec = null
    try { rec = $app.findRecordById(users, targetId) } catch (_) { rec = null }
    if (!rec) return e.json(404, { error: "account_not_found", message: "账号不存在。" })
    var username = String(rec.get("username") || "")
    $app.delete(rec)
    auditLog("registration.reject", targetId, "拒绝并删除注册申请：" + username)
    return e.json(200, { ok: true, id: targetId, username: username })
  } catch (err) {
    return e.json(500, { error: "reject_failed", message: String(err && err.message || err) })
  }
}, requireAdmin)

// ---------------------------------------------------------------------------
// 改密码：改自己的须验旧密码；monika 可改 marin-dev 的（不需旧密码，
// 她在账号管理里本就能看到当前密码）；marin-dev 不可改 monika 的。
// 密码值永不记入日志；改 marin-dev 的密码时同步更新 admin_secrets。
// ---------------------------------------------------------------------------
routerAdd("POST", "/api/admin/accounts/{id}/password", function (e) {
  function auditLog(action, target, detail) {
    try {
      var lc = $app.findCollectionByNameOrId("admin_logs")
      var lr = new Record(lc)
      lr.set("actor", String(e.auth.id))
      lr.set("actor_name", String(e.auth.get("username") || ""))
      lr.set("action", action)
      lr.set("target", target || "")
      lr.set("detail", detail || "")
      $app.save(lr)
    } catch (_) {}
  }
  try {
    var targetId = String(e.request.pathValue("id"))
    var actorId = String(e.auth.id)
    var body = e.requestInfo().body || {}
    var newPassword = String(body.newPassword || "")
    if (newPassword.length < 8 || newPassword.length > 64) {
      return e.json(400, { error: "invalid_password", message: "新密码至少 8 位，最多 64 位。" })
    }
    var isSelf = targetId === actorId
    var isDevTarget = targetId === "982plwg0mksh3cz"
    var isMonikaActor = actorId === "5aipu96dx5kooxu"
    if (!isSelf && !(isDevTarget && isMonikaActor)) {
      return e.json(403, { error: "forbidden", message: "只能修改自己的密码；开发账号的密码仅 monika 可改。" })
    }
    var users = $app.findCollectionByNameOrId("mes_users")
    var rec = null
    try { rec = $app.findRecordById(users, targetId) } catch (_) { rec = null }
    if (!rec) return e.json(404, { error: "account_not_found", message: "账号不存在。" })
    if (isSelf) {
      var oldPassword = String(body.oldPassword || "")
      var ok = false
      try { ok = !!rec.validatePassword(oldPassword) } catch (_) { ok = false }
      if (!ok) return e.json(400, { error: "wrong_old_password", message: "旧密码不正确。" })
    }
    rec.setPassword(newPassword)
    $app.save(rec)
    // marin-dev 改密后，账号管理里展示的密码同步更新。
    if (isDevTarget) {
      try {
        var secCol = $app.findCollectionByNameOrId("admin_secrets")
        var secRecs = $app.findRecordsByFilter(secCol, "name = 'marin-dev-password'", "-created", 1, 0)
        if (secRecs.length > 0) {
          secRecs[0].set("value", newPassword)
          $app.save(secRecs[0])
        } else {
          var sr = new Record(secCol)
          sr.set("name", "marin-dev-password")
          sr.set("value", newPassword)
          $app.save(sr)
        }
      } catch (_) {}
    }
    auditLog("account.password_change", targetId, "修改密码：" + String(rec.get("username") || ""))
    return e.json(200, { ok: true })
  } catch (err) {
    return e.json(500, { error: "password_failed", message: String(err && err.message || err) })
  }
}, requireAdmin)

// ---------------------------------------------------------------------------
// 留言审核：列表（作者、时间、来源页、处理状态）
// ---------------------------------------------------------------------------
routerAdd("GET", "/api/admin/feedback", function (e) {
  try {
    var col = $app.findCollectionByNameOrId("site_feedback")
    var q = e.requestInfo().query || {}
    var page = parseInt(q.page || "1", 10); if (!(page > 0)) page = 1
    var perPage = parseInt(q.perPage || "50", 10); if (!(perPage > 0)) perPage = 50; if (perPage > 100) perPage = 100
    var recs = $app.findRecordsByFilter(col, "", "-created", perPage, (page - 1) * perPage)
    var total = $app.countRecords(col)
    var items = []
    for (var i = 0; i < recs.length; i++) {
      items.push({
        id: String(recs[i].id),
        message: String(recs[i].get("message") || ""),
        page_path: String(recs[i].get("page_path") || ""),
        author_name: String(recs[i].get("author_name") || ""),
        handled: !!recs[i].get("handled"),
        created: String(recs[i].get("created") || ""),
      })
    }
    return e.json(200, { page: page, perPage: perPage, totalItems: total, items: items })
  } catch (err) {
    return e.json(500, { error: "feedback_failed", message: String(err && err.message || err) })
  }
}, requireAdmin)

// ---------------------------------------------------------------------------
// 留言审核：标记已处理
// ---------------------------------------------------------------------------
routerAdd("POST", "/api/admin/feedback/{id}/handle", function (e) {
  function auditLog(action, target, detail) {
    try {
      var lc = $app.findCollectionByNameOrId("admin_logs")
      var lr = new Record(lc)
      lr.set("actor", String(e.auth.id))
      lr.set("actor_name", String(e.auth.get("username") || ""))
      lr.set("action", action)
      lr.set("target", target || "")
      lr.set("detail", detail || "")
      $app.save(lr)
    } catch (_) {}
  }
  try {
    var col = $app.findCollectionByNameOrId("site_feedback")
    var rec = null
    try { rec = $app.findRecordById(col, e.request.pathValue("id")) } catch (_) { rec = null }
    if (!rec) return e.json(404, { error: "feedback_not_found", message: "留言不存在。" })
    rec.set("handled", true)
    $app.save(rec)
    var msg = String(rec.get("message") || "")
    auditLog("feedback.handle", String(rec.id), "标记留言已处理：" + msg.slice(0, 80))
    return e.json(200, { ok: true, id: String(rec.id), handled: true })
  } catch (err) {
    return e.json(500, { error: "handle_failed", message: String(err && err.message || err) })
  }
}, requireAdmin)

// ---------------------------------------------------------------------------
// 学习数据：各账号进度总览（只读）
// ---------------------------------------------------------------------------
routerAdd("GET", "/api/admin/progress", function (e) {
  try {
    var col = $app.findCollectionByNameOrId("player_progress")
    var recs = $app.findRecordsByFilter(col, "", "-updated", 100, 0)
    var users = $app.findCollectionByNameOrId("mes_users")
    var items = []
    for (var i = 0; i < recs.length; i++) {
      var userId = ""
      try { var u = recs[i].get("user"); if (u) userId = String(u) } catch (_) {}
      var username = ""
      if (userId) {
        try { var ur = $app.findRecordById(users, userId); username = String(ur.get("username") || "") } catch (_) {}
      }
      var chapterStatus = null
      try { chapterStatus = recs[i].get("chapter_status") } catch (_) {}
      var gauges = null
      try { gauges = recs[i].get("gauges") } catch (_) {}
      items.push({
        id: String(recs[i].id),
        user: userId,
        username: username,
        chapter_status: chapterStatus,
        gauges: gauges,
        updated: String(recs[i].get("updated") || ""),
      })
    }
    return e.json(200, { items: items })
  } catch (err) {
    return e.json(500, { error: "progress_failed", message: String(err && err.message || err) })
  }
}, requireAdmin)

// ---------------------------------------------------------------------------
// 日志：审计日志查看（按操作人、操作类型筛选，倒序）
// ---------------------------------------------------------------------------
routerAdd("GET", "/api/admin/logs", function (e) {
  try {
    var col = $app.findCollectionByNameOrId("admin_logs")
    var q = e.requestInfo().query || {}
    var page = parseInt(q.page || "1", 10); if (!(page > 0)) page = 1
    var perPage = parseInt(q.perPage || "50", 10); if (!(perPage > 0)) perPage = 50; if (perPage > 100) perPage = 100
    var filter = ""
    var params = {}
    var parts = []
    if (q.actor) { parts.push("actor = {:actor}"); params.actor = String(q.actor) }
    if (q.action) { parts.push("action = {:action}"); params.action = String(q.action) }
    filter = parts.join(" && ")
    var recs = $app.findRecordsByFilter(col, filter, "-created", perPage, (page - 1) * perPage, params)
    var total = filter ? $app.findRecordsByFilter(col, filter, "", 0, 0, params).length : $app.countRecords(col)
    var items = []
    for (var i = 0; i < recs.length; i++) {
      items.push({
        id: String(recs[i].id),
        actor: String(recs[i].get("actor") || ""),
        actor_name: String(recs[i].get("actor_name") || ""),
        action: String(recs[i].get("action") || ""),
        target: String(recs[i].get("target") || ""),
        detail: String(recs[i].get("detail") || ""),
        created: String(recs[i].get("created") || ""),
      })
    }
    return e.json(200, { page: page, perPage: perPage, totalItems: total, items: items })
  } catch (err) {
    return e.json(500, { error: "logs_failed", message: String(err && err.message || err) })
  }
}, requireAdmin)

// ---------------------------------------------------------------------------
// 题目管理：新增 / 修改 / 删除章节题目。
// 同时写入仓库源文件 public/content/levels/chN.json 与线上
// pb_public/content/levels/chN.json。保存时校验 docs/content-format.md
// 红线（单题单解、题干不漏答案、三句话讲解、术语存在）与题目质量标准。
//
// 题目质量标准（松本 2026-12-08）：题目不要只是 AI 能看懂选对，必须贴近
// 现实、让从业者能看懂选对；每道题要讲清业务道理（为什么这么做），帮他理解
// 并记忆业务、成为独当一面的实施/运维；不要出靠抠字眼、纯记忆定义就能蒙对
// 的题。服务端强制：题干与讲解有最低篇幅、consultant 必须讲清业务道理，
// 且保存时须由管理员确认符合该标准（qualityConfirmed），否则拒绝保存。
// ---------------------------------------------------------------------------
routerAdd("POST", "/api/admin/questions", function (e) {
  var REPO_CONTENT = "/data/mes/src/repo/public/content"
  var LIVE_CONTENT = "/data/mes/app/pb_public/content"
  var QUALITY_STANDARD = "题目不要只是 AI 能看懂选对，必须贴近现实、让从业者能看懂选对；每道题要讲清业务道理（为什么这么做），帮他理解并记忆业务、成为独当一面的实施/运维；不要出靠抠字眼、纯记忆定义就能蒙对的题。"
  function auditLog(action, target, detail) {
    try {
      var lc = $app.findCollectionByNameOrId("admin_logs")
      var lr = new Record(lc)
      lr.set("actor", String(e.auth.id))
      lr.set("actor_name", String(e.auth.get("username") || ""))
      lr.set("action", action)
      lr.set("target", target || "")
      lr.set("detail", detail || "")
      $app.save(lr)
    } catch (_) {}
  }
  function decodeUtf8Bytes(bytes) {
    var out = ""
    var i = 0
    var len = bytes.length
    while (i < len) {
      var b = bytes[i++] & 0xff
      if (b < 0x80) { out += String.fromCharCode(b); continue }
      if (b >= 0xc0 && b < 0xe0 && i < len) {
        out += String.fromCharCode(((b & 0x1f) << 6) | (bytes[i++] & 0x3f)); continue
      }
      if (b >= 0xe0 && b < 0xf0 && i + 1 < len) {
        var b1 = bytes[i++] & 0x3f, b2 = bytes[i++] & 0x3f
        out += String.fromCharCode(((b & 0x0f) << 12) | (b1 << 6) | b2); continue
      }
      if (b >= 0xf0 && i + 2 < len) {
        var c1 = bytes[i++] & 0x3f, c2 = bytes[i++] & 0x3f, c3 = bytes[i++] & 0x3f
        var cp = ((b & 0x07) << 18) | (c1 << 12) | (c2 << 6) | c3
        cp -= 0x10000
        out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff)); continue
      }
      out += "\ufffd"
    }
    return out
  }
  function readJson(path) {
    var raw = $os.readFile(path)
    var text = (typeof raw === "string") ? raw : decodeUtf8Bytes(raw)
    return JSON.parse(text)
  }
  function nonEmptyStr(v) { return typeof v === "string" && v.trim().length > 0 }
  // 请求体经 Go 的 map 解析后键顺序会乱；保存前按规范顺序重建对象，
  // 其余未知键按原顺序追加（不丢数据），避免每次编辑都产生整题重排的 diff。
  function normalizeItem(stage, item) {
    var order = stage.type === "match"
      ? ["id", "text", "answer", "term_ids", "feedback"]
      : stage.type === "sort"
        ? ["id", "text", "note"]
        : ["id", "prompt", "options", "answer", "term_ids", "feedback"]
    var out = {}
    for (var i = 0; i < order.length; i++) {
      if (item[order[i]] !== undefined) out[order[i]] = item[order[i]]
    }
    for (var k in item) {
      if (order.indexOf(k) < 0) out[k] = item[k]
    }
    if (Array.isArray(out.options)) {
      out.options = out.options.map(function (o) {
        var oo = {}
        if (o.id !== undefined) oo.id = o.id
        if (o.text !== undefined) oo.text = o.text
        for (var ok in o) { if (ok !== "id" && ok !== "text") oo[ok] = o[ok] }
        return oo
      })
    }
    if (out.feedback && typeof out.feedback === "object") {
      var fb = out.feedback
      var nfb = {}
      var fbOrder = ["factory", "data", "consultant"]
      for (var j = 0; j < fbOrder.length; j++) {
        if (fb[fbOrder[j]] !== undefined) nfb[fbOrder[j]] = fb[fbOrder[j]]
      }
      for (var fk in fb) { if (fbOrder.indexOf(fk) < 0) nfb[fk] = fb[fk] }
      out.feedback = nfb
    }
    return out
  }
  // 按 docs/content-format.md 红线 + 题目质量标准校验一道题；返回 "" 表示通过，否则返回原因。
  function validateItem(stage, item, terms) {
    var fb = item.feedback
    if (!fb || !nonEmptyStr(fb.factory) || !nonEmptyStr(fb.data) || !nonEmptyStr(fb.consultant)) {
      return "答错讲解三句话（factory/data/consultant）一个都不能省。"
    }
    if (String(fb.factory).trim().length < 10 || String(fb.data).trim().length < 10) {
      return "讲解每句话至少 10 个字，要把现实后果和数据道理讲清楚。"
    }
    if (String(fb.consultant).trim().length < 15) {
      return "consultant 必须讲清业务道理（为什么这么做），至少 15 个字。"
    }
    if (stage.type === "sort") {
      if (!nonEmptyStr(item.text) || String(item.text).trim().length < 5) return "排序步骤文字不能为空。"
      if (!nonEmptyStr(item.note) || String(item.note).trim().length < 5) return "排序每步都要带 note 讲解。"
      return ""
    }
    var tids = item.term_ids
    if (!Array.isArray(tids) || tids.length === 0) return "term_ids 必填，至少关联一个真实术语。"
    for (var i = 0; i < tids.length; i++) {
      if (!terms[tids[i]]) return "term_ids 引用了不存在的术语：" + tids[i]
    }
    if (stage.type === "match") {
      if (!nonEmptyStr(item.text) || String(item.text).trim().length < 10) return "引语至少 10 个字，要写具体场景，不要只写定义。"
      if (!item.answer || !terms[item.answer]) return "match 的 answer 必须是术语库里的概念。"
      if (stage.concepts.indexOf(item.answer) < 0) return "match 的 answer 必须在 concepts 里。"
      if (String(item.text).indexOf(terms[item.answer].term) >= 0) return "题干不得出现答案术语的字样：" + terms[item.answer].term
    } else if (stage.type === "quiz" || stage.type === "fill") {
      if (!nonEmptyStr(item.prompt) || String(item.prompt).trim().length < 15) return "题干至少 15 个字，要写真实业务场景，不要只考定义。"
      if (!Array.isArray(item.options) || item.options.length < 2) return "至少要有 2 个选项。"
      var seen = {}
      for (var j = 0; j < item.options.length; j++) {
        var o = item.options[j]
        if (!o.id || !nonEmptyStr(o.text)) return "选项 id 与文字都不能为空。"
        if (seen[o.id]) return "选项 id 重复：" + o.id
        seen[o.id] = true
      }
      var correct = null
      for (var k = 0; k < item.options.length; k++) {
        if (item.options[k].id === item.answer) correct = item.options[k]
      }
      if (!correct) return "answer 必须在 options 里。"
      var stem = String(item.prompt).replace(/____/g, "")
      if (stem.indexOf(String(correct.text)) >= 0) return "题干不得出现正确选项的原文字样（靠抠字眼蒙对不算）。"
    } else {
      return "不支持的 stage 类型：" + String(stage.type)
    }
    return ""
  }
  try {
    var body = e.requestInfo().body || {}
    var chapter = Number(body.chapter)
    if (chapter !== 1 && chapter !== 2 && chapter !== 3 && chapter !== 4 && chapter !== 5) {
      return e.json(400, { error: "invalid_chapter", message: "chapter 只能是 1–5。" })
    }
    var stageId = String(body.stageId || "")
    var itemId = String(body.itemId || "")
    var mode = String(body.mode || "update")
    if (mode !== "update" && mode !== "add" && mode !== "delete") {
      return e.json(400, { error: "invalid_mode", message: "mode 只能是 update/add/delete。" })
    }
    if (!stageId || !itemId) {
      return e.json(400, { error: "invalid_id", message: "stageId 与 itemId 不能为空。" })
    }
    var fileName = "ch" + chapter + ".json"
    var repoPath = REPO_CONTENT + "/levels/" + fileName
    var livePath = LIVE_CONTENT + "/levels/" + fileName
    var level = null
    try { level = readJson(repoPath) } catch (err) {
      return e.json(500, { error: "read_failed", message: "读章节文件失败。" })
    }
    if (!level || level.chapter !== chapter || !Array.isArray(level.stages)) {
      return e.json(500, { error: "invalid_level", message: "章节文件结构异常。" })
    }
    var stage = null
    for (var si = 0; si < level.stages.length; si++) {
      if (String(level.stages[si].id) === stageId) stage = level.stages[si]
    }
    if (!stage) return e.json(404, { error: "stage_not_found", message: "找不到该 stage：" + stageId })
    if (stage.type === "judge") {
      return e.json(400, { error: "judge_not_editable", message: "judge 关由 match 题库自动衍生，不可直接编辑；请改对应的 match 题。" })
    }
    var arrName = stage.type === "match" ? "quotes" : (stage.type === "sort" ? "steps" : "questions")
    var arr = stage[arrName]
    if (!Array.isArray(arr)) {
      return e.json(500, { error: "invalid_stage", message: "该 stage 没有可编辑的题目数组。" })
    }
    var idx = -1
    for (var ai = 0; ai < arr.length; ai++) {
      if (String(arr[ai].id) === itemId) idx = ai
    }
    var action = ""
    var stemSummary = ""
    if (mode === "delete") {
      if (idx < 0) return e.json(404, { error: "item_not_found", message: "找不到该题：" + itemId })
      var removed = arr[idx]
      stemSummary = String(removed.text || removed.prompt || "")
      arr.splice(idx, 1)
      action = "question.delete"
    } else {
      // 新增/修改须确认符合题目质量标准。
      if (body.qualityConfirmed !== true) {
        return e.json(400, { error: "quality_unconfirmed", message: "请先确认这道题符合出题标准：" + QUALITY_STANDARD })
      }
      var item = body.item
      if (!item || typeof item !== "object") {
        return e.json(400, { error: "invalid_item", message: "item 不能为空。" })
      }
      if (String(item.id || "") !== itemId) {
        return e.json(400, { error: "id_mismatch", message: "item.id 必须与 itemId 一致，且已上线题目的 id 不可改。" })
      }
      if (mode === "add" && idx >= 0) {
        return e.json(400, { error: "id_exists", message: "该 id 已存在：" + itemId })
      }
      if (mode === "update" && idx < 0) {
        return e.json(404, { error: "item_not_found", message: "找不到该题：" + itemId })
      }
      var terms = {}
      try {
        var termsData = readJson(REPO_CONTENT + "/terms.json")
        for (var ti = 0; ti < (termsData.terms || []).length; ti++) {
          terms[termsData.terms[ti].id] = termsData.terms[ti]
        }
      } catch (err) {
        return e.json(500, { error: "terms_failed", message: "读术语库失败。" })
      }
      var problem = validateItem(stage, item, terms)
      if (problem) return e.json(400, { error: "validation_failed", message: problem })
      item = normalizeItem(stage, item)
      stemSummary = String(item.text || item.prompt || "")
      if (mode === "add") { arr.push(item); action = "question.add" }
      else { arr[idx] = item; action = "question.update" }
    }
    var out = JSON.stringify(level, null, 2) + "\n"
    try {
      $os.writeFile(repoPath, out, 0o644)
      $os.writeFile(livePath, out, 0o644)
    } catch (err) {
      return e.json(500, { error: "write_failed", message: "写章节文件失败：" + String(err && err.message || err) })
    }
    auditLog(action, fileName + "#" + stageId + "/" + itemId, (mode === "delete" ? "删除题目：" : (mode === "add" ? "新增题目：" : "修改题目：")) + stemSummary.slice(0, 80))
    return e.json(200, { ok: true, file: fileName, stageId: stageId, itemId: itemId, mode: mode })
  } catch (err) {
    return e.json(500, { error: "question_failed", message: String(err && err.message || err) })
  }
}, requireAdmin)
