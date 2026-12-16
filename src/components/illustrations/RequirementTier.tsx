// 需求分级：必须做 / 上线后再做 / 明确不做三档，先做能上线的
export function RequirementTier() {
  const tiers = [
    { title: "必须做", detail: "不上线不行：报工、库存、追溯", width: "100%", tone: "border-primary bg-primary/15" },
    { title: "上线后再做", detail: "有价值不挡路：工位拍照上传", width: "82%", tone: "border-border bg-card" },
    { title: "明确不做", detail: "范围外先说清，免得边做边加", width: "64%", tone: "border-border bg-muted" },
  ]
  return (
    <div
      className="w-full min-w-0 py-2"
      role="img"
      aria-label="需求分级三档：必须做的是不上线不行的报工、库存、追溯；上线后再做的是工位拍照上传这类不挡路的；明确不做的先说清范围，避免边做边加导致范围失控"
    >
      <div className="mx-auto flex max-w-sm flex-col items-center gap-1.5">
        {tiers.map((t) => (
          <div key={t.title} style={{ width: t.width }} className={"rounded-xl border-2 px-3 py-2 text-center shadow-sm " + t.tone}>
            <span className="text-xs font-bold text-foreground">{t.title}</span>
            <span className="text-xs text-muted-foreground"> · {t.detail}</span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        按影响面与紧急度分档——先做能上线的，防范围失控
      </p>
    </div>
  )
}
