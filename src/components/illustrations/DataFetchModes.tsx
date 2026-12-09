import { Inbox, Radio, Timer } from "lucide-react"

// 三路取数对照：REST 轮询（问一次答一次）/ WebSocket（服务端推）/ MQTT（按主题订阅）+ Webhook 一笔
export function DataFetchModes() {
  return (
    <div
      className="w-full min-w-0 py-2"
      role="img"
      aria-label="三路取数对照：REST 轮询是客户端定时问一次，WebSocket 是服务端有变化就推过来，MQTT 是按主题订阅自动收到；Webhook 是对方有事主动推到接收地址"
    >
      <div className="flex min-w-0 flex-col items-stretch gap-1">
        <div className="rounded-xl border-2 border-border bg-card px-3 py-2 shadow-sm">
          <p className="flex items-center gap-1.5 text-xs font-bold text-foreground">
            <Timer className="h-4 w-4 shrink-0 text-primary" aria-hidden />
            REST 轮询：问一次，答一次
            <span className="ml-auto font-normal text-muted-foreground">客户端定时问</span>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">每分钟调一次 history 接口拉数据；简单、好排错，实时性差一截</p>
          <p className="mt-1 text-xs text-muted-foreground">适合：报表、定时同步、第一次联调先跑通</p>
        </div>
        <div className="rounded-xl border-2 border-primary bg-primary/15 px-3 py-2 shadow-sm">
          <p className="flex items-center gap-1.5 text-xs font-bold text-foreground">
            <Radio className="h-4 w-4 shrink-0 text-primary" aria-hidden />
            WebSocket：一直连着，变了就推
            <span className="ml-auto font-normal text-muted-foreground">服务端主动推</span>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">值一变屏幕马上跟着变，不用等下一轮轮询</p>
          <p className="mt-1 text-xs text-muted-foreground">适合：实时看板、状态一变就要看见的场合</p>
        </div>
        <div className="rounded-xl border-2 border-border bg-card px-3 py-2 shadow-sm">
          <p className="flex items-center gap-1.5 text-xs font-bold text-foreground">
            <Inbox className="h-4 w-4 shrink-0 text-primary" aria-hidden />
            MQTT：按主题订阅，自动收到
            <span className="ml-auto font-normal text-muted-foreground">发布—订阅</span>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">订阅 factory/devices/#，全部设备的消息自动到；不用一台一台去问</p>
          <p className="mt-1 text-xs text-muted-foreground">适合：多设备采数、全厂状态一次收齐</p>
        </div>
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        还有第四条路：Webhook——对方有事主动推到你的接收地址，适合跨系统报警。选哪条先看实时性要求
      </p>
    </div>
  )
}
