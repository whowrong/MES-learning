import { useCallback, useEffect, useState } from "react"
import { formatAdminDate,
  listAdminProgress,
  type ProgressAdminItem } from "@/lib/adminApi"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

/** 学习数据：各账号进度总览（只读）。 */
export function ProgressTab() {
  const [items, setItems] = useState<ProgressAdminItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const load = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const data = await listAdminProgress()
      setItems(data.items)
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载失败。")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <Card>
      <CardHeader>
        <CardTitle>学习数据</CardTitle>
        <CardDescription>各账号进度总览（只读，不可在此修改任何学习数据）。</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {loading && <p className="text-sm text-muted-foreground">加载中…</p>}
        {!loading && items.length === 0 && <p className="text-sm text-muted-foreground">还没有学习进度记录。</p>}
        {!loading && items.length > 0 && (
          <ul className="space-y-2">
            {items.map((item) => {
              const chapters = item.chapter_status ? Object.entries(item.chapter_status) : []
              const gauges = item.gauges ? Object.entries(item.gauges) : []
              return (
                <li key={item.id} className="rounded-xl border border-border/70 px-4 py-3">
                  <p className="font-semibold text-foreground">
                    {item.username || item.user || "未知账号"}
                    <span className="ml-2 font-mono text-xs font-normal text-muted-foreground">{item.user}</span>
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    章节：{chapters.length > 0 ? chapters.map(([k, v]) => `第${k.replace("ch", "")}章 ${v}`).join("、") : "无"}
                  </p>
                  {gauges.length > 0 && (
                    <p className="mt-1 text-sm text-muted-foreground">
                      能力：{gauges.map(([k, v]) => `${k} ${v}`).join("、")}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-muted-foreground">
                    更新于 {formatAdminDate(item.updated)}
                  </p>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
