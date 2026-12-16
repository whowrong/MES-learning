// 慢查询：先看 EXPLAIN 扫描行数，三大常见原因是缺索引、字段套函数、隐式类型转换
export function SlowQuery() {
  const causes = [
    { title: "缺索引", detail: "只能全表扫描，表越大越慢" },
    { title: "字段上套函数", detail: "DATE(created_at) 让索引失效，函数挪到常量侧" },
    { title: "隐式类型转换", detail: "字符串列拿数字比，索引同样用不上" },
  ]
  return (
    <div
      className="w-full min-w-0 py-2"
      role="img"
      aria-label="慢查询排查：先看 EXPLAIN 的扫描行数；常见原因有缺索引导致全表扫描、在字段上套函数让索引失效、隐式类型转换让索引失效"
    >
      <div className="mx-auto max-w-sm rounded-xl border-2 border-primary bg-primary/15 px-3 py-2 text-center shadow-sm">
        <p className="text-xs font-bold text-foreground">第一步：EXPLAIN 看扫描行数</p>
        <p className="mt-0.5 text-xs text-muted-foreground">扫了全表还是只扫几行，一眼分清</p>
      </div>
      <div className="mx-auto mt-2 flex max-w-sm flex-col gap-1.5">
        {causes.map((c) => (
          <div key={c.title} className="flex items-center gap-2 rounded-xl border-2 border-destructive/40 bg-destructive/10 px-3 py-1.5 shadow-sm">
            <span className="shrink-0 rounded-full bg-destructive/15 px-2 py-0.5 text-[11px] font-bold text-destructive">{c.title}</span>
            <span className="min-w-0 text-xs text-foreground">{c.detail}</span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        报表慢先查索引在不在、用没用上，别先怪服务器
      </p>
    </div>
  )
}
