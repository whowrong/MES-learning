/// <reference path="../pb_data/types.d.ts" />
// Private local-login account for the standalone MES-learning deployment.
// No public signup, profile edits, OAuth, OTP, password management, or superuser tokens.
// On a fresh install, provision exactly one app account via server-scoped env values.
// These variables are consumed only by this bootstrap; custom shell executors must use
// a sanitized environment and must never inherit them.
//
// 2026-12-08 注册审核制：公开注册表单提交申请（用户名/邮箱/密码），服务端 hook
// 强制 verified=false 并剥离非白名单字段；登录要求 verified=true（authRule），
// 账号此时无法登录；管理员在后台批准（verified=true）或拒绝（删除记录）后才可登录。
// 已存在的账号（monika、marin-dev）在迁移时一并视为已验证，不会被锁住。

onBootstrap(function (e) {
  e.next()
  var collection = null
  try { collection = $app.findCollectionByNameOrId("mes_users") } catch (_) {}
  if (!collection) {
    try {
      collection = new Collection({
        type: "auth",
        name: "mes_users",
        listRule: null,
        viewRule: null,
        createRule: null,
        updateRule: null,
        deleteRule: null,
        manageRule: null,
        authRule: "verified = true",
        passwordAuth: { enabled: true, identityFields: ["username"] },
        oauth2: { enabled: false, providers: [] },
        otp: { enabled: false },
        mfa: { enabled: false },
      })
      $app.save(collection)
      try { $app.logger().info("MES private auth collection created; public signup is disabled") } catch (_) {}
    } catch (err) {
      try { $app.logger().error("MES auth collection bootstrap failed: " + String(err && err.message || err)) } catch (_) {}
      return
    }
  }

  // 注册审核制迁移（2026-12-08）：登录要求 verified=true；已存在账号全部视为
  // 已验证；未使用的内置 users 集合公开注册口子一并关死。
  try {
    var ruleChanged = false
    try {
      if (String(collection.authRule || "") !== "verified = true") {
        collection.authRule = "verified = true"
        ruleChanged = true
      }
    } catch (_) {}
    if (ruleChanged) {
      $app.save(collection)
      try { $app.logger().info("MES authRule migrated to verified-only login") } catch (_) {}
    }
    // 只补已存在的两个管理员账号（monika、marin-dev），不碰之后注册的待审账号。
    try {
      var adminIds = ["5aipu96dx5kooxu", "982plwg0mksh3cz"]
      for (var i = 0; i < adminIds.length; i++) {
        var existingRec = null
        try { existingRec = $app.findRecordById(collection, adminIds[i]) } catch (_) { existingRec = null }
        if (existingRec && !existingRec.get("verified")) {
          existingRec.set("verified", true)
          $app.save(existingRec)
          try { $app.logger().info("MES grandfathered verified=true for " + String(existingRec.get("username") || adminIds[i])) } catch (_) {}
        }
      }
    } catch (err) {
      try { $app.logger().error("MES grandfather verified failed: " + String(err && err.message || err)) } catch (_) {}
    }
  } catch (_) {}
  try {
    var usersCol = $app.findCollectionByNameOrId("users")
    if (usersCol && usersCol.createRule !== null) {
      usersCol.createRule = null
      $app.save(usersCol)
      try { $app.logger().info("MES closed public signup on unused users collection") } catch (_) {}
    }
  } catch (_) {}

  // Idempotently seed one owner account on a clean deployment. Never overwrite an
  // existing account's password on restart. Both values must be supplied together.
  var email = String($os.getenv("MES_APP_LOGIN_EMAIL") || "").trim()
  var password = String($os.getenv("MES_APP_LOGIN_PASSWORD") || "")
  if (!email && !password) return
  if (!email || !password || email.length > 320 || password.length < 12) {
    try { $app.logger().error("MES app account bootstrap requires an email and a password of at least 12 characters") } catch (_) {}
    return
  }
  // Keep this deployment single-account: changing the injected email later must not
  // silently create another app account with the same access to shared progress.
  try {
    // Fail closed if the existing account state cannot be read: a transient DB
    // or schema error must never be interpreted as an empty collection.
    if ($app.countRecords(collection) > 0) return
  } catch (err) {
    try { $app.logger().error("MES app account bootstrap stopped because existing accounts could not be checked") } catch (_) {}
    return
  }
  try {
    var account = new Record(collection)
    account.set("email", email)
    account.setPassword(password)
    account.set("verified", true)
    $app.save(account)
    try { $app.logger().info("MES initial app account created") } catch (_) {}
  } catch (err) {
    try { $app.logger().error("MES app account bootstrap failed: " + String(err && err.message || err)) } catch (_) {}
  }
})

// 公开注册申请：只收用户名/邮箱/密码三个白名单字段，其余一律丢弃；
// 服务端强制 verified=false，审核通过前无法登录（authRule）。不返回 token。
routerAdd("POST", "/api/auth/register", function (e) {
  var body = e.requestInfo().body || {}
  var username = String(body.username || "").trim()
  var email = String(body.email || "").trim()
  var password = String(body.password || "")
  if (!/^[A-Za-z0-9_]{3,30}$/.test(username)) {
    return e.json(400, { error: "invalid_username", message: "用户名为 3–30 位字母、数字或下划线。" })
  }
  if (email.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return e.json(400, { error: "invalid_email", message: "邮箱格式不正确。" })
  }
  if (password.length < 8 || password.length > 64) {
    return e.json(400, { error: "invalid_password", message: "密码至少 8 位，最多 64 位。" })
  }
  try {
    var col = $app.findCollectionByNameOrId("mes_users")
    var rec = new Record(col)
    rec.set("username", username)
    rec.set("email", email)
    rec.setPassword(password)
    rec.set("verified", false)
    $app.save(rec)
    return e.json(200, { ok: true, message: "申请已提交，等待管理员审核，审核通过后即可登录。" })
  } catch (err) {
    // 不区分用户名/邮箱重复与否，避免枚举已注册账号。
    return e.json(400, { error: "register_failed", message: "用户名或邮箱已被使用，或信息不符合要求。" })
  }
})
