import { ArrowDown, Database, KeyRound, LayoutDashboard, PackageCheck, Send, ShieldAlert } from "lucide-react"

// 一次接口调用的旅程：登录拿凭证 → 带凭证发请求 → 拿回 JSON → 落库 → 看板；401 先查凭证
export function ApiRequestFlow() {
  return (
    <div
      className="w-full min-w-0 py-2"
      role="img"
      aria-label="一次接口调用的旅程：先登录拿临时凭证，再带凭证发请求，服务端回一包 JSON，数据落库后画成看板；凭证过期回 401，要重新登录"
    >
      <div className="flex min-w-0 flex-col items-stretch gap-1">
        <div className="rounded-xl border-2 border-border bg-card px-3 py-2 shadow-sm">
          <p className="flex items-center gap-1.5 text-xs font-bold text-foreground">
            <Send className="h-4 w-4 shrink-0 text-primary" aria-hidden />
            ① 登录拿凭证
            <span className="ml-auto font-normal text-muted-foreground">POST /api/v1/auth/login</span>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">用户名 + 口令换一串临时凭证，只放变量里，不写进命令和文件</p>
        </div>
        <div className="flex items-center justify-center gap-1 text-[11px] text-primary" aria-hidden>
          <ArrowDown className="h-4 w-4" />
          凭证放进请求头 Authorization
        </div>
        <div className="rounded-xl border-2 border-primary bg-primary/15 px-3 py-2 shadow-sm">
          <p className="flex items-center gap-1.5 text-xs font-bold text-foreground">
            <KeyRound className="h-4 w-4 shrink-0 text-primary" aria-hidden />
            ② 带凭证发请求
            <span className="ml-auto font-normal text-muted-foreground">GET /api/v1/devices</span>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">查设备列表、拉 history 遥测、查批次，每种业务各有自己的地址</p>
        </div>
        <div className="flex items-center justify-center gap-1 text-[11px] text-primary" aria-hidden>
          <ArrowDown className="h-4 w-4" />
          服务端认凭证
        </div>
        <div className="rounded-xl border-2 border-border bg-card px-3 py-2 shadow-sm">
          <p className="flex items-center gap-1.5 text-xs font-bold text-foreground">
            <ShieldAlert className="h-4 w-4 shrink-0 text-destructive" aria-hidden />
            凭证过期或没带 → 401
            <span className="ml-auto font-normal text-muted-foreground">先查凭证，别先怀疑设备</span>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">401 是「我不知道你是谁」，重新登录再拿一串新的</p>
        </div>
        <div className="flex items-center justify-center gap-1 text-[11px] text-primary" aria-hidden>
          <ArrowDown className="h-4 w-4" />
          凭证有效 → 200
        </div>
        <div className="rounded-xl border-2 border-border bg-card px-3 py-2 shadow-sm">
          <p className="flex items-center gap-1.5 text-xs font-bold text-foreground">
            <PackageCheck className="h-4 w-4 shrink-0 text-primary" aria-hidden />
            ③ 拿回一包 JSON
            <span className="ml-auto font-normal text-muted-foreground">设备列表 / 遥测 / 批次</span>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">先看一眼数据的日期：接口通不通、数据新不新是两回事</p>
        </div>
        <div className="flex items-center justify-center gap-1 text-[11px] text-primary" aria-hidden>
          <ArrowDown className="h-4 w-4" />
          落库再算
        </div>
        <div className="rounded-xl border-2 border-border bg-card px-3 py-2 shadow-sm">
          <p className="flex items-center gap-1.5 text-xs font-bold text-foreground">
            <Database className="h-4 w-4 shrink-0 text-primary" aria-hidden />
            ④ 写进本地库
            <span className="ml-auto font-normal text-muted-foreground">equipment_readings 表</span>
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
            <LayoutDashboard className="h-4 w-4 shrink-0 text-primary" aria-hidden />
            用 SQL 查最近 10 条对一下数，再画成设备状态看板
          </p>
        </div>
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        顺序错了就调不通：先登录拿凭证，再发请求；401 先查凭证，别先跑车间看设备
      </p>
    </div>
  )
}
