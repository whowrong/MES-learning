import { Clock3, Database, MonitorCheck } from "lucide-react"

// 遥测三核对：先看时间戳新不新，再看状态与故障码，最后落库与页面对数
export function TelemetryCheck() {
  return (
    <div
      className="w-full min-w-0 py-2"
      role="img"
      aria-label="遥测三核对：先看最新一条的时间戳是不是今天的，再看运行状态和故障码，最后把落库的数和设备页面上的数逐个对上；接口调通不等于数据是新的"
    >
      <div className="flex min-w-0 flex-col items-stretch gap-1">
        <div className="rounded-xl border-2 border-primary bg-primary/15 px-3 py-2 shadow-sm">
          <p className="flex items-center gap-1.5 text-xs font-bold text-foreground">
            <Clock3 className="h-4 w-4 shrink-0 text-primary" aria-hidden />
            先看时间戳：数据是不是今天的
            <span className="ml-auto font-normal text-muted-foreground">第一核对</span>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">接口能调通、条数也不少，最新一条却停在上个月——看板再漂亮也是旧闻</p>
        </div>
        <div className="rounded-xl border-2 border-border bg-card px-3 py-2 shadow-sm">
          <p className="flex items-center gap-1.5 text-xs font-bold text-foreground">
            <MonitorCheck className="h-4 w-4 shrink-0 text-primary" aria-hidden />
            再看状态与故障码：设备现在怎么样
            <span className="ml-auto font-normal text-muted-foreground">第二核对</span>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">run_state 是 RUN 还是 IDLE、fault_code 是不是 0，寄存器值在不在合理范围</p>
        </div>
        <div className="rounded-xl border-2 border-border bg-card px-3 py-2 shadow-sm">
          <p className="flex items-center gap-1.5 text-xs font-bold text-foreground">
            <Database className="h-4 w-4 shrink-0 text-primary" aria-hidden />
            最后落库对数：三处要对得上
            <span className="ml-auto font-normal text-muted-foreground">第三核对</span>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">拉回来的数、写进库的数、看板上的数逐个核对，对不上先别庆祝调通</p>
        </div>
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        口诀：先新鲜、再状态、后对数——顺序反了，拿着旧数据做判断最危险
      </p>
    </div>
  )
}
