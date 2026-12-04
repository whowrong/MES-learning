// 缺料分析：工单需求 −（库存 + 在途）= 缺口，缺口按停工风险排序
export function ShortageCalc() {
  return (
    <div
      className="w-full min-w-0 py-2"
      role="img"
      aria-label="缺料分析：缺口等于工单需求减库存加在途，缺口按停工风险排序，先补会停线的料"
    >
      <div className="flex min-w-0 flex-wrap items-center justify-center gap-1.5 text-center">
        <span className="rounded-xl border-2 border-border bg-card px-2.5 py-1.5 text-xs font-bold text-foreground shadow-sm">工单需求</span>
        <span className="text-sm font-bold text-muted-foreground" aria-hidden>−</span>
        <span className="rounded-xl border-2 border-border bg-card px-2.5 py-1.5 text-xs font-bold text-foreground shadow-sm">（库存 + 在途）</span>
        <span className="text-sm font-bold text-muted-foreground" aria-hidden>=</span>
        <span className="rounded-xl border-2 border-destructive/40 bg-destructive/10 px-2.5 py-1.5 text-xs font-bold text-foreground shadow-sm">缺口</span>
      </div>
      <div className="mt-3 rounded-xl border-2 border-destructive/40 bg-destructive/10 px-3 py-2 text-center shadow-sm">
        <p className="text-xs font-bold text-foreground">这批椅子到装配还差 200 个脚垫</p>
        <p className="mt-0.5 text-xs text-muted-foreground">整条线只能等——缺口不补，开工就是停工</p>
      </div>
      <div className="mt-3 flex min-w-0 flex-col gap-1.5">
        <p className="text-center text-xs font-bold text-foreground">按停工风险排序，先补会停线的料</p>
        {[
          { rank: "①", text: "会停线的料最先补", tone: "border-destructive/40 bg-destructive/10" },
          { rank: "②", text: "有安全库存顶着的往后放", tone: "border-border bg-card" },
          { rank: "③", text: "能调拨、能替代的最后处理", tone: "border-border bg-card" },
        ].map((row) => (
          <div key={row.rank} className={`flex items-center gap-2 rounded-xl border-2 px-3 py-1.5 shadow-sm ${row.tone}`}>
            <span className="font-mono text-xs font-bold text-primary">{row.rank}</span>
            <span className="text-xs text-foreground">{row.text}</span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">计算依据是 BOM；开工前算一遍，别等开工了才发现料不够</p>
    </div>
  )
}
