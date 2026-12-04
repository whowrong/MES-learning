import { ArrowDown } from "lucide-react"

// 数据清洗：脏数据 → 五项清洗动作 → 干净数据，挡在正式库之外
const ACTIONS = ["去重", "编码统一", "字段对齐", "格式规范", "逻辑校验"]

export function DataCleaning() {
  return (
    <div
      className="w-full min-w-0 py-2"
      role="img"
      aria-label="数据清洗：同一台设备三个名字等脏数据，经过去重、编码统一、字段对齐、格式规范、逻辑校验，变成一个标准编码并保留映射表"
    >
      <div className="flex min-w-0 flex-col items-stretch gap-1">
        <div className="rounded-xl border-2 border-destructive/40 bg-destructive/10 px-3 py-2 shadow-sm">
          <p className="text-xs font-bold text-foreground">脏数据</p>
          <p className="mt-0.5 text-xs text-muted-foreground">同一台设备三个名字 · 编码不统一 · 字段缺失</p>
        </div>
        <div className="flex justify-center" aria-hidden>
          <ArrowDown className="h-4 w-4 text-primary" />
        </div>
        <div className="rounded-xl border-2 border-border bg-card px-3 py-2 shadow-sm">
          <p className="text-xs font-bold text-foreground">清洗动作</p>
          <div className="mt-1.5 flex min-w-0 flex-wrap gap-1">
            {ACTIONS.map((a) => (
              <span key={a} className="rounded-full border border-border bg-background px-2 py-0.5 text-[11px] font-medium text-foreground">
                {a}
              </span>
            ))}
          </div>
        </div>
        <div className="flex justify-center" aria-hidden>
          <ArrowDown className="h-4 w-4 text-primary" />
        </div>
        <div className="rounded-xl border-2 border-primary bg-primary/15 px-3 py-2 shadow-sm">
          <p className="text-xs font-bold text-foreground">干净数据</p>
          <p className="mt-0.5 text-xs text-muted-foreground">同一台设备只有一个标准编码，并保留映射表</p>
        </div>
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        把脏数据挡在正式库之外——主数据脏，全系统跟着脏
      </p>
    </div>
  )
}
