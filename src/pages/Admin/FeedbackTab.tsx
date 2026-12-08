import { useCallback, useEffect, useState } from "react"
import { formatAdminDate,
  handleFeedback,
  listAdminFeedback,
  type FeedbackAdminItem } from "@/lib/adminApi"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

/** 留言审核：留言列表（作者、时间、来源页、处理状态），标记已处理。 */
export function FeedbackTab() {
  const [items, setItems] = useState<FeedbackAdminItem[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [msg, setMsg] = useState("")
  const [busyId, setBusyId] = useState("")

  const load = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const data = await listAdminFeedback(1)
      setItems(data.items)
      setTotal(data.totalItems)
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载失败。")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function markHandled(id: string) {
    setBusyId(id)
    setMsg("")
    setError("")
    try {
      await handleFeedback(id)
      setMsg("已标记为已处理。")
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
        <CardTitle>留言审核</CardTitle>
        <CardDescription>
          全部留言（共 {total} 条）。monika 的留言可直接处理；其他人的留言按约定先与站长共同审核再改。
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {msg && <p role="status" className="text-sm text-primary">{msg}</p>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {loading && <p className="text-sm text-muted-foreground">加载中…</p>}
        {!loading && items.length === 0 && <p className="text-sm text-muted-foreground">还没有留言。</p>}
        {!loading && items.length > 0 && (
          <ul className="space-y-2">
            {items.map((item) => (
              <li key={item.id} className="rounded-xl border border-border/70 px-4 py-3">
                <p className="whitespace-pre-wrap text-sm leading-6 text-foreground">{item.message}</p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground">
                    {item.author_name || "匿名"}
                    {" · "}
                    {formatAdminDate(item.created)}
                    {item.page_path ? ` · 来自 ${item.page_path}` : ""}
                    {" · "}
                    {item.handled ? "已处理" : "待处理"}
                  </p>
                  {!item.handled && (
                    <Button type="button" size="sm" className="rounded-full" disabled={busyId === item.id} onClick={() => void markHandled(item.id)}>
                      标记已处理
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
