/// <reference path="../pb_data/types.d.ts" />
// 留言板：读取公开，发表需登录；发帖人由服务端从登录账号写入，请求体里的 author 一律忽略。
// PocketBase uses null (not an empty string) to lock normal REST API access.
//
// FINDINGS (2026-12-01, verified live on PocketBase 0.40.6):
// 1. Route handlers CANNOT see file-level variables. The original POST
//    handler kept its rate-limit state in an IIFE closure
//    (`var lastAcceptedAt` inside `(function () { ... })()`); every request
//    threw `ReferenceError: lastAcceptedAt is not defined` at the rate
//    check, which sat BEFORE the try/catch, so the request died with the
//    generic 400 "Something went wrong while processing your request." and
//    nothing was logged or saved. A top-level `var` fails exactly the same
//    way (proven with a probe route: `probeState is not defined`). So this
//    file keeps NO state outside handler functions: the in-memory 2 s rate
//    limiter was removed. Abuse protection is the honeypot field + the
//    1–1200 character validation; the raw collection API stays locked.
//    (If a rate limit is ever wanted again, it must be backed by the
//    database, e.g. compare against the newest record's `created`.)
// 2. The collection's `created` / `updated` system fields were removed from
//    the `_collections` model during troubleshooting while their SQLite
//    columns still existed, which made re-adding the fields fail with
//    "duplicate column name". The orphaned columns were dropped from the
//    table (2026-12-01) so the onBootstrap migration below can re-add the
//    fields cleanly. The collection defines only business fields
//    (message / page_path); the core manages the system date fields.
//
// 2026-12-08 留言板登录改造：POST 要求 mes_users 登录（未登录 401）；
// 服务端从 e.auth 取发帖人 id 与用户名写入 author / author_name（请求体里的
// author 一律忽略）；新增 handled 字段供后台标记已处理。读取 GET 仍公开。

onBootstrap(function (e) {
  e.next()
  try {
    var existing = $app.findCollectionByNameOrId("site_feedback")
    // 旧版集合的 created / updated 字段是在排查中途被临时移除的，这里补回，
    // 让留言列表能按时间倒序、展示时间。缺失时补，不缺时不动。
    if (!existing.fields.getByName("created")) {
      existing.fields.add(new AutodateField({ name: "created", system: true, onCreate: true, onUpdate: false }))
    }
    if (!existing.fields.getByName("updated")) {
      existing.fields.add(new AutodateField({ name: "updated", system: true, onCreate: true, onUpdate: true }))
    }
    // 2026-12-08：补发帖人（author 指向 mes_users）与处理状态字段。
    var MES_USERS_ID = ""
    try { var muCol = $app.findCollectionByNameOrId("mes_users"); if (muCol) MES_USERS_ID = String(muCol.id) } catch (_) {}
    function hasField(name) {
      try { return !!existing.fields.getByName(name) } catch (_) {}
      try {
        for (var k = 0; k < existing.fields.length; k++) {
          if (String(existing.fields[k].name) === String(name)) return true
        }
      } catch (_) {}
      return false
    }
    var changed = false
    if (MES_USERS_ID && !hasField("author")) {
      existing.fields.add(new RelationField({ name: "author", collectionId: MES_USERS_ID, cascadeDelete: false, minSelect: 0, maxSelect: 1 }))
      changed = true
    }
    if (!hasField("author_name")) {
      existing.fields.add(new Field({ name: "author_name", type: "text", max: 64 }))
      changed = true
    }
    if (!hasField("handled")) {
      existing.fields.add(new Field({ name: "handled", type: "bool" }))
      changed = true
    }
    if (changed) {
      $app.save(existing)
      try { $app.logger().info("site_feedback upgraded: +author/author_name/handled") } catch (_) {}
    }
    return
  } catch (_) {}

  try {
    var collection = new Collection({
      type: "base",
      name: "site_feedback",
      listRule: null,
      viewRule: null,
      createRule: null,
      updateRule: null,
      deleteRule: null,
      fields: [
        { name: "message", type: "text", required: true, max: 1200 },
        { name: "page_path", type: "text", max: 200 },
        { name: "author_name", type: "text", max: 64 },
        { name: "handled", type: "bool" },
      ],
    })
    $app.save(collection)
  } catch (err) {
    try { $app.logger().error("site_feedback bootstrap failed: " + String(err && err.message || err)) } catch (_) {}
  }
})

routerAdd("POST", "/api/site_feedback", function (e) {
  // 发帖必须登录：未登录 401；只认 mes_users 账号（superuser 也不走浏览器接口）。
  if (!e.auth) throw new UnauthorizedError("登录后才能留言")
  if (e.auth.isSuperuser() || e.auth.collection().name !== "mes_users") {
    throw new ForbiddenError("MES app account required")
  }
  var body = e.requestInfo().body || {}
  // Honeypot: answer like a successful submission, but never persist the bot's payload.
  if (String(body.website || "").trim()) return e.json(200, { ok: true })

  var message = typeof body.message === "string" ? body.message.trim() : ""
  if (!message || message.length > 1200) {
    return e.json(400, { error: "invalid_feedback", message: "反馈内容需为 1–1200 个字符。" })
  }
  var pagePath = typeof body.page_path === "string" ? body.page_path.trim() : ""
  if (pagePath.length > 200 || (pagePath && pagePath.charAt(0) !== "/")) pagePath = ""

  try {
    var collection = $app.findCollectionByNameOrId("site_feedback")
    var record = new Record(collection)
    record.set("message", message)
    record.set("page_path", pagePath)
    // 发帖人只取服务端登录态，请求体里的 author 一律忽略。
    try { record.set("author", String(e.auth.id)) } catch (_) {}
    try { record.set("author_name", String(e.auth.get("username") || "")) } catch (_) {}
    try { record.set("handled", false) } catch (_) {}
    $app.save(record)
    return e.json(200, { ok: true })
  } catch (err) {
    try { $app.logger().error("site_feedback submit failed: " + String(err && err.message || err)) } catch (_) {}
    return e.json(500, { error: "feedback_unavailable" })
  }
})

// Guestbook: anyone can read the message list (message / page / time / author
// name are exposed, no account ids). Posting requires login (see above);
// the raw collection API remains locked.
routerAdd("GET", "/api/site_feedback", function (e) {
  try {
    var collection = $app.findCollectionByNameOrId("site_feedback")
    var q = e.requestInfo().query || {}
    var page = parseInt(q.page || "1", 10); if (!(page > 0)) page = 1
    var perPage = parseInt(q.perPage || "50", 10); if (!(perPage > 0)) perPage = 50; if (perPage > 100) perPage = 100
    var records = $app.findRecordsByFilter(collection, "", "-created", perPage, (page - 1) * perPage)
    var total = $app.countRecords(collection)
    var items = []
    for (var i = 0; i < records.length; i++) {
      items.push({ id: records[i].id, message: records[i].get("message"), page_path: records[i].get("page_path"), created: records[i].get("created"), author_name: records[i].get("author_name") || "" })
    }
    return e.json(200, { page: page, perPage: perPage, totalItems: total, items: items })
  } catch (err) {
    try { $app.logger().error("site_feedback read failed: " + String(err && err.message || err)) } catch (_) {}
    return e.json(500, { error: "feedback_unavailable" })
  }
})
