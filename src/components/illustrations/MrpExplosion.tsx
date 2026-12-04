import { ArrowDown } from "lucide-react"

// MRP 逐层展开：销售订单 → BOM 展开算毛需求 → 扣库存与在途得净需求 → 提前期倒推下单日
// 数字取自术语卡示例：37 台泵，每台 2 个轴承，库存 20，在途 10，提前期 7 天
export function MrpExplosion() {
  return (
    <div
      className="w-full min-w-0 py-2"
      role="img"
      aria-label="MRP 逐层展开：37 台泵的订单按 BOM 展开得轴承毛需求 74 个，扣库存 20 与在途 10 得净需求 44 个，提前期 7 天倒推最晚 7 天前下采购单"
    >
      <div className="mx-auto flex max-w-sm flex-col items-stretch gap-1">
        <div className="rounded-xl border-2 border-border bg-card px-3 py-2 text-center shadow-sm">
          <p className="text-xs text-muted-foreground">销售订单</p>
          <p className="font-mono text-base font-bold text-foreground">37 台泵</p>
        </div>
        <div className="flex justify-center" aria-hidden>
          <ArrowDown className="h-4 w-4 text-primary" />
        </div>
        <div className="rounded-xl border-2 border-border bg-card px-3 py-2 text-center shadow-sm">
          <p className="text-xs text-muted-foreground">按 BOM 逐层展开 · 每台泵 2 个轴承</p>
          <p className="font-mono text-base font-bold text-foreground">毛需求 74 个轴承</p>
        </div>
        <div className="flex justify-center" aria-hidden>
          <ArrowDown className="h-4 w-4 text-primary" />
        </div>
        <div className="rounded-xl border-2 border-border bg-card px-3 py-2 text-center shadow-sm">
          <p className="text-xs text-muted-foreground">扣减现有量 · 库存 20 + 在途 10</p>
          <p className="font-mono text-base font-bold text-foreground">净需求 44 个轴承</p>
        </div>
        <div className="flex justify-center" aria-hidden>
          <ArrowDown className="h-4 w-4 text-primary" />
        </div>
        <div className="rounded-xl border-2 border-primary bg-primary/15 px-3 py-2 text-center shadow-sm">
          <p className="text-xs text-muted-foreground">结合提前期倒推 · 采购提前期 7 天</p>
          <p className="font-mono text-base font-bold text-foreground">最晚 7 天前下采购单</p>
        </div>
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        净需求 = 毛需求 −（现有库存 + 在途 − 已分配）；BOM 不准、库存不准，MRP 算出来就是垃圾
      </p>
    </div>
  )
}
