// 索引：无索引全表扫描逐行找，有索引像书的目录直达目标行
export function SqlIndex() {
  const cells = Array.from({ length: 12 }, (_, i) => i)
  return (
    <div
      className="w-full min-w-0 py-2"
      role="img"
      aria-label="索引对比：没有索引时全表扫描逐行找，月度汇总要分钟级；报工表按工单号建索引后像查书的目录直达目标行，降到毫秒级；代价是占存储、写入变慢"
    >
      <div className="mx-auto flex max-w-sm flex-col gap-2">
        <div className="rounded-xl border-2 border-destructive/40 bg-destructive/10 px-3 py-2 shadow-sm">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-xs font-bold text-foreground">无索引：全表扫描</p>
            <p className="font-mono text-xs font-bold text-destructive">分钟级</p>
          </div>
          <div className="mt-1.5 flex gap-1" aria-hidden>
            {cells.map((i) => (
              <span key={i} className="h-5 min-w-0 flex-1 rounded bg-destructive/40" />
            ))}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">每一行都看一遍，才知道哪行是你要的工单</p>
        </div>
        <div className="rounded-xl border-2 border-primary bg-primary/15 px-3 py-2 shadow-sm">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-xs font-bold text-foreground">有索引：目录直达</p>
            <p className="font-mono text-xs font-bold text-primary">毫秒级</p>
          </div>
          <div className="mt-1.5 flex gap-1" aria-hidden>
            {cells.map((i) => (
              <span key={i} className={i === 7 ? "h-5 min-w-0 flex-1 rounded bg-primary" : "h-5 min-w-0 flex-1 rounded bg-muted"} />
            ))}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">报工表按工单号建索引，查哪张工单直接翻到那几行</p>
        </div>
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        代价是占存储、写入变慢——只给高频过滤和关联字段建，别见字段就建
      </p>
    </div>
  )
}
