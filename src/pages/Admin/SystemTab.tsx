import { useEffect, useState } from "react"
import { loadLevel } from "@/content/loader"
import { getAdminOverview, type AdminOverview } from "@/lib/adminApi"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

/** 系统：站点信息（计数：账号 / 进度 / 留言 / 题目）与部署说明。 */
export function SystemTab() {
  const [overview, setOverview] = useState<AdminOverview | null>(null)
  const [questionCount, setQuestionCount] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError("")
      try {
        const ov = await getAdminOverview()
        if (cancelled) return
        setOverview(ov)
        let total = 0
        for (let ch = 1; ch <= 5; ch++) {
          const level = await loadLevel(ch)
          for (const stage of level.stages) {
            if (stage.type === "match") total += stage.quotes.length
            else if (stage.type === "quiz" || stage.type === "fill") total += stage.questions.length
            else if (stage.type === "sort") total += stage.steps.length
          }
        }
        if (!cancelled) setQuestionCount(total)
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "加载失败。")
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <Card>
      <CardHeader>
        <CardTitle>系统</CardTitle>
        <CardDescription>
          站点信息与计数。构建与部署记录在仓库 marin-dev 分支的提交历史里；题目计数在前端实时统计各章节题目总数。
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {loading && <p className="text-sm text-muted-foreground">加载中…</p>}
        {!loading && overview && (
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-border/70 px-4 py-3">
              <dt className="text-xs text-muted-foreground">账号</dt>
              <dd className="mt-1 text-xl font-bold text-foreground">{overview.accounts}</dd>
            </div>
            <div className="rounded-xl border border-border/70 px-4 py-3">
              <dt className="text-xs text-muted-foreground">待审注册</dt>
              <dd className="mt-1 text-xl font-bold text-foreground">{overview.pendingRegistrations}</dd>
            </div>
            <div className="rounded-xl border border-border/70 px-4 py-3">
              <dt className="text-xs text-muted-foreground">学习进度记录</dt>
              <dd className="mt-1 text-xl font-bold text-foreground">{overview.progressRecords}</dd>
            </div>
            <div className="rounded-xl border border-border/70 px-4 py-3">
              <dt className="text-xs text-muted-foreground">留言</dt>
              <dd className="mt-1 text-xl font-bold text-foreground">{overview.feedback}</dd>
            </div>
            <div className="rounded-xl border border-border/70 px-4 py-3">
              <dt className="text-xs text-muted-foreground">审计日志</dt>
              <dd className="mt-1 text-xl font-bold text-foreground">{overview.logs}</dd>
            </div>
            <div className="rounded-xl border border-border/70 px-4 py-3">
              <dt className="text-xs text-muted-foreground">题目总数</dt>
              <dd className="mt-1 text-xl font-bold text-foreground">{questionCount ?? "—"}</dd>
            </div>
          </dl>
        )}
        <p className="text-sm leading-6 text-muted-foreground">
          站点：车间操盘手 · MES 实施模拟器。管理员仅 monika 与开发账号 marin-dev；后台所有操作记审计日志，
          密码值永不记入日志。Basic Auth 已拆除后，应用登录是唯一门禁。
        </p>
      </CardContent>
    </Card>
  )
}
