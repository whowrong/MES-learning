import { useCallback, useEffect, useState } from "react"
import { Eye, EyeOff } from "lucide-react"
import {
  changeAccountPassword,
  formatAdminDate,
  listAdminAccounts,
  MARIN_DEV_ID,
  MONIKA_ID,
  type AdminAccount,
} from "@/lib/adminApi"
import { pb } from "@/lib/pb"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"

/**
 * 账号管理：全部账号列表；开发账号 marin-dev 置顶，并向管理员展示其密码
 * （密码明文仅管理员可见，服务端单独存取、不记入日志；这是测试账号的特殊安排）。
 * 可修改自己与开发账号的密码（走服务端 hook，不在日志与前端留存密码值）。
 */
export function AccountsTab() {
  const [accounts, setAccounts] = useState<AdminAccount[]>([])
  const [devPassword, setDevPassword] = useState<string | null>(null)
  const [showDevPassword, setShowDevPassword] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [msg, setMsg] = useState("")
  const [targetId, setTargetId] = useState("")
  const [oldPassword, setOldPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState("")

  const selfId = String(pb.authStore.model?.id || "")
  const isMonika = selfId === MONIKA_ID

  const load = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const data = await listAdminAccounts()
      setAccounts(data.items)
      setDevPassword(data.devPassword)
      if (!targetId) setTargetId(selfId)
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载失败。")
    } finally {
      setLoading(false)
    }
  }, [selfId, targetId])

  useEffect(() => {
    void load()
  }, [load])

  async function submitPassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError("")
    setMsg("")
    const isSelf = targetId === selfId
    if (!targetId) {
      setFormError("请选择要修改的账号。")
      return
    }
    if (isSelf && !oldPassword) {
      setFormError("修改自己的密码需要输入旧密码。")
      return
    }
    if (newPassword.length < 8 || newPassword.length > 64) {
      setFormError("新密码至少 8 位，最多 64 位。")
      return
    }
    if (newPassword !== confirmPassword) {
      setFormError("两次输入的新密码不一致。")
      return
    }
    setBusy(true)
    try {
      await changeAccountPassword(targetId, {
        oldPassword: isSelf ? oldPassword : undefined,
        newPassword,
      })
      setMsg("密码已修改。")
      setOldPassword("")
      setNewPassword("")
      setConfirmPassword("")
      if (targetId === MARIN_DEV_ID) await load()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "修改失败。")
    } finally {
      setBusy(false)
    }
  }

  const targetIsSelf = targetId === selfId

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>账号管理</CardTitle>
          <CardDescription>
            全部账号列表。开发账号 marin-dev 置顶；仅管理员可进本页。
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {loading && <p className="text-sm text-muted-foreground">加载中…</p>}
          {!loading && accounts.length > 0 && (
            <ul className="space-y-2">
              {accounts.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 px-4 py-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground">
                      {a.username}
                      {a.id === MARIN_DEV_ID && <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">开发账号</span>}
                      {a.id === MONIKA_ID && <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">站长</span>}
                    </p>
                    <p className="text-sm text-muted-foreground">{a.email}</p>
                    <p className="text-xs text-muted-foreground">
                      {a.verified ? "已审核通过" : "待审核"} · 注册于 {formatAdminDate(a.created)}
                    </p>
                  </div>
                  {a.id === MARIN_DEV_ID && (
                    <div className="flex items-center gap-2 rounded-lg border border-border/70 bg-background/70 px-3 py-2">
                      <span className="text-xs text-muted-foreground">开发账号密码</span>
                      <code className="font-mono text-sm">{showDevPassword ? (devPassword ?? "未设置") : "••••••••"}</code>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={showDevPassword ? "隐藏开发账号密码" : "显示开发账号密码"}
                        onClick={() => setShowDevPassword((v) => !v)}
                      >
                        {showDevPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>修改密码</CardTitle>
          <CardDescription>
            改自己的密码需要输入旧密码；monika 还可以直接改开发账号 marin-dev 的密码（不需要旧密码，
            因为上面已能看到当前密码）。marin-dev 不能改 monika 的密码。密码值不记入日志。
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submitPassword} className="max-w-md space-y-3">
            <label className="block space-y-1.5 text-sm font-medium">
              <span>修改哪个账号</span>
              <select
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value={selfId}>自己的账号</option>
                {isMonika && <option value={MARIN_DEV_ID}>开发账号 marin-dev</option>}
              </select>
            </label>
            {targetIsSelf && (
              <label className="block space-y-1.5 text-sm font-medium">
                <span>旧密码</span>
                <Input type="password" autoComplete="current-password" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} />
              </label>
            )}
            <label className="block space-y-1.5 text-sm font-medium">
              <span>新密码</span>
              <Input type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="至少 8 位" />
            </label>
            <label className="block space-y-1.5 text-sm font-medium">
              <span>确认新密码</span>
              <Input type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
            </label>
            {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
            {msg && <p role="status" className="text-sm text-primary">{msg}</p>}
            <Button type="submit" disabled={busy} className="rounded-full">
              {busy ? "修改中…" : "修改密码"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
