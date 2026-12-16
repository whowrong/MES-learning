// 实施蓝图到上线切换：调研→蓝图→配置开发→切换（截止点/窗口/回滚）→验收
export function BlueprintGoLive() {
  const steps = [
    { title: "需求调研", detail: "现场怎么干活，先摸清", hot: false },
    { title: "实施蓝图", detail: "流程怎么走 · 数据怎么落 · 边界到哪", hot: true },
    { title: "配置开发", detail: "照蓝图做，不边做边改图纸", hot: false },
    { title: "上线切换", detail: "18:00 停旧录入 → 导入 → 22:00 前补录对账，备好回滚", hot: true },
    { title: "上线验收", detail: "按蓝图逐项核对签字", hot: false },
  ]
  return (
    <div
      className="w-full min-w-0 py-2"
      role="img"
      aria-label="从实施蓝图到上线切换：需求调研后输出蓝图，写清流程怎么走、数据怎么落、边界到哪；照蓝图配置开发；上线切换定数据截止点与切换窗口，备好回滚方案；最后按蓝图验收"
    >
      <div className="mx-auto flex max-w-sm flex-col">
        {steps.map((s, i) => (
          <div key={s.title} className="flex flex-col items-center">
            {i > 0 && <span className="py-0.5 text-sm font-bold text-primary" aria-hidden>↓</span>}
            <div className={"w-full rounded-xl border-2 px-3 py-1.5 text-center shadow-sm " + (s.hot ? "border-primary bg-primary/15" : "border-border bg-card")}>
              <span className="text-xs font-bold text-foreground">{s.title}</span>
              <span className="text-xs text-muted-foreground"> · {s.detail}</span>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        蓝图是配置与验收的共同依据；切换先定截止点和回滚，再谈上线
      </p>
    </div>
  )
}
