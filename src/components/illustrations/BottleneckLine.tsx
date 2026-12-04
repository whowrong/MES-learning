// 产线瓶颈：五个工位循环时间条，最慢的工位决定全线速度
// 秒数与术语卡示例一致：瓶颈 45 秒，其余工位都在 40 秒以内
const STATIONS: Array<{ name: string; seconds: number; bottleneck?: boolean }> = [
  { name: "洗瓶", seconds: 38 },
  { name: "灌装", seconds: 45, bottleneck: true },
  { name: "封盖", seconds: 36 },
  { name: "贴标", seconds: 32 },
  { name: "装箱", seconds: 40 },
]

export function BottleneckLine() {
  return (
    <div
      className="w-full min-w-0 py-2"
      role="img"
      aria-label="产线瓶颈：灌装线五个工位，灌装 45 秒最慢是瓶颈，其余工位都在 40 秒以内，全线速度由最慢工位决定"
    >
      <div className="flex min-w-0 flex-col gap-2">
        {STATIONS.map((s) => (
          <div key={s.name} className="flex min-w-0 items-center gap-2">
            <span className={`w-10 shrink-0 text-right text-xs font-bold ${s.bottleneck ? "text-primary" : "text-foreground"}`}>
              {s.name}
            </span>
            <div className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
              <div
                className={`h-full rounded-full ${s.bottleneck ? "bg-primary" : "bg-primary/40"}`}
                style={{ width: `${Math.round((s.seconds / 45) * 100)}%` }}
              />
            </div>
            <span className="w-12 shrink-0 font-mono text-xs text-muted-foreground">{s.seconds} 秒</span>
            {s.bottleneck ? (
              <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">瓶颈</span>
            ) : (
              <span className="w-10 shrink-0" aria-hidden />
            )}
          </div>
        ))}
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        全线速度 = 最慢工位 45 秒；想提产先提瓶颈——工位级循环时间和停机数据就是用来找它的
      </p>
    </div>
  )
}
