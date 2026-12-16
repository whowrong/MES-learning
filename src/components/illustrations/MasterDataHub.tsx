// 主数据枢纽：物料/BOM/工艺/工作中心/客商都挂在主数据上，单据全引用它
export function MasterDataHub() {
  const spokes = [
    { x: 56, y: 34, label: "物料主档" },
    { x: 264, y: 34, label: "BOM" },
    { x: 48, y: 102, label: "工艺路线" },
    { x: 272, y: 102, label: "工作中心" },
    { x: 160, y: 170, label: "客户 · 供应商" },
  ]
  return (
    <div
      className="w-full min-w-0 py-2"
      role="img"
      aria-label="主数据枢纽图：物料主档、BOM、工艺路线、工作中心、客户与供应商都挂在主数据上，所有业务单据都引用主数据计算，主数据脏则全系统跟着脏"
    >
      <svg viewBox="0 0 320 196" className="mx-auto w-full max-w-sm" aria-hidden>
        {spokes.map((s) => (
          <line key={s.label} x1="160" y1="98" x2={s.x} y2={s.y} stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 3" className="text-muted-foreground" />
        ))}
        <circle cx="160" cy="98" r="36" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="2" className="text-primary" />
        <text x="160" y="95" textAnchor="middle" fontSize="15" fontWeight="700" fill="currentColor" className="text-foreground">主数据</text>
        <text x="160" y="112" textAnchor="middle" fontSize="9" fill="currentColor" className="text-muted-foreground">一切账的底账</text>
        {spokes.map((s) => (
          <g key={s.label}>
            <rect x={s.x - 42} y={s.y - 14} width="84" height="28" rx="9" fill="currentColor" fillOpacity="0.06" stroke="currentColor" strokeWidth="1.5" className="text-border" />
            <text x={s.x} y={s.y + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="currentColor" className="text-foreground">{s.label}</text>
          </g>
        ))}
      </svg>
      <div className="mx-auto mt-1 max-w-sm rounded-xl border-2 border-destructive/40 bg-destructive/10 px-3 py-2 text-center shadow-sm">
        <p className="text-xs font-bold text-foreground">工单、报工、库存、MRP 全引用它计算</p>
        <p className="mt-0.5 text-xs text-muted-foreground">编码、名称、单位错一个，后面每张单据都错</p>
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        主数据是地基：先给物料上户口（编码/名称/单位/属性），再谈单据
      </p>
    </div>
  )
}
