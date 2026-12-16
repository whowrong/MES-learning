// 库存准确率：账实相符记录数 ÷ 记录总数，验收线常要求 ≥95%
export function InventoryAccuracy() {
  return (
    <div
      className="w-full min-w-0 py-2"
      role="img"
      aria-label="库存准确率公式：账实相符的库存记录数除以库存记录总数乘以百分之百；盘点 200 条有 12 条不符，准确率 94%，未达 95% 验收线"
    >
      <div className="flex min-w-0 flex-wrap items-center justify-center gap-1.5 text-center">
        <span className="rounded-xl border-2 border-primary bg-primary/15 px-2.5 py-1.5 text-xs font-bold text-foreground shadow-sm">账实相符记录数</span>
        <span className="text-sm font-bold text-muted-foreground" aria-hidden>÷</span>
        <span className="rounded-xl border-2 border-border bg-card px-2.5 py-1.5 text-xs font-bold text-foreground shadow-sm">库存记录总数</span>
        <span className="text-sm font-bold text-muted-foreground" aria-hidden>× 100% =</span>
        <span className="rounded-xl border-2 border-border bg-card px-2.5 py-1.5 text-xs font-bold text-foreground shadow-sm">库存准确率</span>
      </div>
      <div className="mx-auto mt-4 max-w-sm">
        <div className="flex items-baseline justify-between text-xs">
          <span className="font-bold text-foreground">盘点 200 条，12 条账实不符</span>
          <span className="font-mono font-bold text-destructive">188 ÷ 200 = 94%</span>
        </div>
        <div className="relative mt-1.5 h-4 rounded-full bg-muted" aria-hidden>
          <div className="h-full rounded-full bg-primary" style={{ width: "94%" }} />
          <div className="absolute top-[-4px] h-6 w-0.5 bg-destructive" style={{ left: "95%" }} />
        </div>
        <p className="mt-1 text-right text-xs text-destructive">红线 = 95% 验收线，没够着</p>
      </div>
      <div className="mx-auto mt-3 flex max-w-sm flex-col gap-1.5">
        <p className="text-center text-xs font-bold text-foreground">准确率低，根因几乎都在单据流</p>
        {["出入库不及时录", "报工漏报", "调拨不走单"].map((t) => (
          <div key={t} className="rounded-xl border-2 border-destructive/40 bg-destructive/10 px-3 py-1.5 text-center text-xs text-foreground shadow-sm">
            {t}
          </div>
        ))}
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        先查不符那几条料最近的单据流水，再定整改——别一上来就全仓盘点
      </p>
    </div>
  )
}
