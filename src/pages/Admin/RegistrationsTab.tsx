import { useCallback, useEffect, useState } from "react"
import { approveAccount,
  formatAdminDate,
  listAdminAccounts,
  rejectAccount,
  type AdminAccount } from "@/lib/adminApi"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

/** 注册审核：待审列表、批准 / 拒绝（删除）。批准后用户可正常登录。 */
export function RegistrationsTab() {
  const [accounts, setAccounts] = useState<AdminAccount[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [msg, setMsg] = useState("")
  const [busyId, setBusyId] = useState("")

  const load = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const data = await listAdminAccounts()
      setAccounts(data.items.filter((a) => !a.verified))
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载失败。")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function act(id: string, username: string, kind: "approve" | "reject") {
    setBusyId(id)
    setMsg("")
    setError("")
    try {
      if (kind === "approve") {
        await approveAccount(id)
        setMsg(`已批准 ${username}，该账号现在可以登录。`)
      } else {
        await rejectAccount(id)
        setMsg(`已拒绝并删除 ${username} 的注册申请。`)
      }
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : "操作失败。")
    } finally {
      setBusyId("")
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>注册审核</CardTitle>
        <CardDescription>
          待审的注册申请。批准后用户可正常登录；拒绝会删除该账号。已批准的账号不在此列。
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {msg && <p role="status" className="text-sm text-primary">{msg}</p>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {loading && <p className="text-sm text-muted-foreground">加载中…</p>}
        {!loading && accounts.length === 0 && <p className="text-sm text-muted-foreground">当前没有待审的注册申请。</p>}
        {!loading && accounts.length > 0 && (
          <ul className="space-y-2">
            {accounts.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 px-4 py-3">
                <div className="min-w-0">
                  <p className="font-semibold text-foreground">{a.username}</p>
                  <p className="text-sm text-muted-foreground">{a.email}</p>
                  <p className="text-xs text-muted-foreground">申请于 {formatAdminDate(a.created)}</p>
                </div>
                <div className="flex gap-2">
                  <Button type="button" size="sm" className="rounded-full" disabled={busyId === a.id} onClick={() => void act(a.id, a.username, "approve")}>
                    批准
                  </Button>
                  <Button type="button" size="sm" variant="outline" className="rounded-full" disabled={busyId === a.id} onClick={() => void act(a.id, a.username, "reject")}>
                    拒绝
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
