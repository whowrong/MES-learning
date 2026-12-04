// 多表关联 JOIN：韦恩图——交集是 INNER JOIN 的结果，左表全留是 LEFT JOIN
// 圆用 currentColor + fillOpacity，样式不依赖 Tailwind 的 fill 工具类
export function JoinVenn() {
  return (
    <div
      className="w-full min-w-0 py-2"
      role="img"
      aria-label="多表关联 JOIN 韦恩图：工单表与报工表相交，交集是 INNER JOIN 的结果，LEFT JOIN 保留左表全部行，右表没有匹配就为空"
    >
      <svg viewBox="0 0 320 150" className="mx-auto w-full max-w-xs" aria-hidden>
        <circle cx="125" cy="75" r="58" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="2" className="text-primary" />
        <circle cx="195" cy="75" r="58" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="2" className="text-primary" />
        <text x="88" y="52" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor" className="text-foreground">工单表</text>
        <text x="232" y="52" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor" className="text-foreground">报工表</text>
        <text x="160" y="72" textAnchor="middle" fontSize="12" fontWeight="700" fill="currentColor" className="text-primary">INNER JOIN</text>
        <text x="160" y="88" textAnchor="middle" fontSize="10" fill="currentColor" className="text-muted-foreground">两边都有的行</text>
        <text x="82" y="112" textAnchor="middle" fontSize="10" fill="currentColor" className="text-muted-foreground">仅左表有</text>
        <text x="238" y="112" textAnchor="middle" fontSize="10" fill="currentColor" className="text-muted-foreground">仅右表有</text>
      </svg>
      <div className="mx-auto flex max-w-sm flex-col gap-1.5">
        <div className="flex items-center gap-2 rounded-xl border-2 border-primary bg-primary/15 px-3 py-1.5 shadow-sm">
          <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">INNER JOIN</span>
          <span className="text-xs text-foreground">只留两边都有的行</span>
        </div>
        <div className="flex items-center gap-2 rounded-xl border-2 border-border bg-card px-3 py-1.5 shadow-sm">
          <span className="rounded-full border border-border bg-background px-2 py-0.5 text-[11px] font-bold text-foreground">LEFT JOIN</span>
          <span className="text-xs text-foreground">左表全保留，没报工的行右表为空</span>
        </div>
        <div className="flex items-center gap-2 rounded-xl border-2 border-border bg-card px-3 py-1.5 shadow-sm">
          <span className="rounded-full border border-border bg-background px-2 py-0.5 text-[11px] font-bold text-muted-foreground">仅右表有</span>
          <span className="text-xs text-muted-foreground">两种 JOIN 都不要</span>
        </div>
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        工单 join 报工 join 物料，得到每张工单的产出明细——先想清要哪块，再选 JOIN
      </p>
    </div>
  )
}
