import { ArrowRight } from "lucide-react"

// 订单到发货全流程：计划段 → 执行段 → 出库段，九个环节一根链
const PHASES: Array<{ label: string; steps: string[] }> = [
  { label: "计划段", steps: ["销售订单", "评审", "生产订单", "计划排产"] },
  { label: "执行段", steps: ["工单下达", "报工", "检验"] },
  { label: "出库段", steps: ["入库", "发货开票"] },
]

export function OrderToShipFlow() {
  return (
    <div
      className="w-full min-w-0 py-2"
      role="img"
      aria-label="订单到发货全流程：销售订单、评审、生产订单、计划排产、工单下达、报工、检验、入库、发货开票九个环节一根链"
    >
      <div className="flex min-w-0 flex-col gap-2">
        {PHASES.map((phase) => (
          <div key={phase.label} className="flex min-w-0 items-start gap-2">
            <span className="w-12 shrink-0 rounded-full bg-primary/15 px-2 py-1 text-center text-[11px] font-bold text-primary">
              {phase.label}
            </span>
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
              {phase.steps.map((step, i) => (
                <span key={step} className="flex min-w-0 items-center gap-1">
                  {i > 0 && <ArrowRight className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />}
                  <span className="rounded-full border border-border bg-card px-2 py-1 text-xs font-medium text-foreground shadow-sm">
                    {step}
                  </span>
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        实施时逐环节确认责任系统与数据交接点；交期告急时，能立刻说清卡在哪个环节、该找哪个系统
      </p>
    </div>
  )
}
