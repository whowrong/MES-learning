import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { ShieldAlert } from "lucide-react"
import { pb } from "@/lib/pb"
import { isAdminId } from "@/lib/adminApi"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { QuestionsTab } from "./QuestionsTab"
import { RegistrationsTab } from "./RegistrationsTab"
import { AccountsTab } from "./AccountsTab"
import { FeedbackTab } from "./FeedbackTab"
import { ProgressTab } from "./ProgressTab"
import { LogsTab } from "./LogsTab"
import { SystemTab } from "./SystemTab"

/**
 * 后台管理（/admin）：仅 monika 与 marin-dev 可进。
 * 前端守卫只做体验（未登录/非管理员看到拒绝页）；真正的权限校验在服务端
 * 每个 /api/admin/* 接口里做，非管理员一律 401/403。
 */
export function AdminPage() {
  const [revision, setRevision] = useState(0)
  useEffect(() => pb.authStore.onChange(() => setRevision((r) => r + 1), true), [])
  const model = pb.authStore.model
  const allowed = !!model && model.collectionName === "mes_users" && isAdminId(model.id)

  if (!allowed) {
    return (
      <div className="mx-auto grid min-h-[60vh] max-w-2xl place-items-center px-4 py-10">
        <div className="w-full rounded-2xl border border-border bg-card/90 p-6 text-center shadow-sm">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="mt-3 text-lg font-bold text-foreground">无权访问后台管理</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            后台管理仅 monika 与开发账号 marin-dev 可进。请先用管理员账号登录。
          </p>
          <div className="mt-5">
            <Button asChild className="rounded-full">
              <Link to="/">返回首页</Link>
            </Button>
          </div>
        </div>
      </div>
    )
  }

  void revision
  return (
    <div className="mx-auto min-h-screen w-full max-w-6xl px-4 py-6 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-xs tracking-widest text-muted-foreground">车间操盘手 · MES 实施模拟器</p>
          <h1 className="mt-1 text-2xl font-bold text-foreground">后台管理</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            当前账号：{String(model?.username || "")}（管理员）
          </p>
        </div>
        <Button asChild variant="outline" className="rounded-full">
          <Link to="/">返回首页</Link>
        </Button>
      </header>
      <Tabs defaultValue="questions" className="mt-6">
        <TabsList className="flex h-auto flex-wrap justify-start gap-1 rounded-2xl p-1">
          <TabsTrigger value="questions">题目管理</TabsTrigger>
          <TabsTrigger value="registrations">注册审核</TabsTrigger>
          <TabsTrigger value="accounts">账号管理</TabsTrigger>
          <TabsTrigger value="feedback">留言审核</TabsTrigger>
          <TabsTrigger value="progress">学习数据</TabsTrigger>
          <TabsTrigger value="logs">日志</TabsTrigger>
          <TabsTrigger value="system">系统</TabsTrigger>
        </TabsList>
        <TabsContent value="questions" className="mt-4"><QuestionsTab /></TabsContent>
        <TabsContent value="registrations" className="mt-4"><RegistrationsTab /></TabsContent>
        <TabsContent value="accounts" className="mt-4"><AccountsTab /></TabsContent>
        <TabsContent value="feedback" className="mt-4"><FeedbackTab /></TabsContent>
        <TabsContent value="progress" className="mt-4"><ProgressTab /></TabsContent>
        <TabsContent value="logs" className="mt-4"><LogsTab /></TabsContent>
        <TabsContent value="system" className="mt-4"><SystemTab /></TabsContent>
      </Tabs>
    </div>
  )
}

export default AdminPage
