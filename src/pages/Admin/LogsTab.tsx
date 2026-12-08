import { useCallback, useEffect, useState } from "react"
import { formatAdminDate,
  listAdminLogs,
  type AdminLogItem } from "@/lib/adminApi"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"

/** 日志：管理操作审计日志查看（按操作人、操作类型筛选，倒序）。 */
export function LogsTab() {
  const [items, setItems] = useState<AdminLogItem[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [actorFilter, setActorFilter] = useState("")
  const [actionFilter, setActionFilter] = useState("")

  const load = useCallback(async (actor: string, action: string) => {
    setLoading(true)
    setError("")
    try {
      const data = await listAdminLogs(actor, action, 1)
      setItems(data.items)
      setTotal(data.totalItems)
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载失败。")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load("", "")
  }, [load])

  return (
    <Card>
      <CardHeader>
        <CardTitle>日志</CardTitle>
        <CardDescription>
          管理操作审计日志（共 {total} 条，倒序）。所有后台操作（题目增改、注册批准 / 拒绝、留言处理、
          密码修改、账号变更）都会记一笔；密码值永不记入日志。
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Input
            value={actorFilter}
            onChange={(e) => setActorFilter(e.target.value)}
            placeholder="按操作人 id 筛选…"
            className="h-9 min-w-44 flex-1 rounded-full"
          />
          <Input
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            placeholder="按操作类型筛选，如 question.update…"
            className="h-9 min-w-52 flex-1 rounded-full"
          />
          <Button type="button" variant="outline" className="rounded-full" onClick={() => void load(actorFilter.trim(), actionFilter.trim())}>
            筛选
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="rounded-full"
            onClick={() => {
              setActorFilter("")
              setActionFilter("")
              void load("", "")
            }}
          >
            清空
          </Button>
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {loading && <p className="text-sm text-muted-foreground">加载中…</p>}
        {!loading && items.length === 0 && <p className="text-sm text-muted-foreground">还没有审计日志。</p>}
        {!loading && items.length > 0 && (
          <ul className="space-y-2">
            {items.map((item) => (
              <li key={item.id} className="rounded-xl border border-border/70 px-4 py-3">
                <p className="text-sm text-foreground">
                  <span className="font-semibold">{item.actor_name || item.actor}</span>
                  {" · "}
                  <span className="font-mono text-xs">{item.action}</span>
                </p>
                {item.detail && <p className="mt-1 text-sm leading-6 text-muted-foreground">{item.detail}</p>}
                <p className="mt-1 text-xs text-muted-foreground">
                  {item.target ? `目标 ${item.target} · ` : ""}
                  {formatAdminDate(item.created)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
