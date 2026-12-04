import { ArrowDown, Briefcase, Factory, Warehouse } from "lucide-react"

// ERP / MES / WMS 三系统分工：经营与计划 → 车间执行 → 仓储，单据在交接点流转
export function ErpMesWms() {
  return (
    <div
      className="w-full min-w-0 py-2"
      role="img"
      aria-label="ERP、MES、WMS 三系统分工：ERP 管经营与计划，MES 管车间执行，WMS 管库位与追溯，三者在单据上交接"
    >
      <div className="flex min-w-0 flex-col items-stretch gap-1">
        <div className="rounded-xl border-2 border-border bg-card px-3 py-2 shadow-sm">
          <p className="flex items-center gap-1.5 text-xs font-bold text-foreground">
            <Briefcase className="h-4 w-4 shrink-0 text-primary" aria-hidden />
            ERP 企业资源计划
            <span className="ml-auto font-normal text-muted-foreground">经营与计划</span>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">销售订单 · 生产订单 · 采购申请 · 成本与财务</p>
        </div>
        <div className="flex items-center justify-center gap-1 text-[11px] text-primary" aria-hidden>
          <ArrowDown className="h-4 w-4" />
          生产订单下发
        </div>
        <div className="rounded-xl border-2 border-primary bg-primary/15 px-3 py-2 shadow-sm">
          <p className="flex items-center gap-1.5 text-xs font-bold text-foreground">
            <Factory className="h-4 w-4 shrink-0 text-primary" aria-hidden />
            MES 制造执行系统
            <span className="ml-auto font-normal text-muted-foreground">车间怎么干</span>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">工单 · 报工 · 检验 · 入库</p>
        </div>
        <div className="flex items-center justify-center gap-1 text-[11px] text-primary" aria-hidden>
          <ArrowDown className="h-4 w-4" />
          入库指令下发 · 库位回写
        </div>
        <div className="rounded-xl border-2 border-border bg-card px-3 py-2 shadow-sm">
          <p className="flex items-center gap-1.5 text-xs font-bold text-foreground">
            <Warehouse className="h-4 w-4 shrink-0 text-primary" aria-hidden />
            WMS 仓储管理系统
            <span className="ml-auto font-normal text-muted-foreground">东西放在哪</span>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">库位分配 · 收货发货 · 盘点 · 批次追溯</p>
        </div>
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        ERP 不碰车间怎么干，MES 不管库位——三系统在单据上交接，出了问题先问卡在哪个交接点
      </p>
    </div>
  )
}
