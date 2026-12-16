// 数据迁移：旧系统/Excel 经字段映射、清洗转换、校验后导入新系统，最后对账
export function DataMigration() {
  const steps = [
    { title: "旧系统 / Excel", detail: "老家的家当：编码、库存、未结单据" },
    { title: "字段映射", detail: "老编码 6 位 → 新编码 8 位，统一补零" },
    { title: "清洗转换 + 校验", detail: "去重、唯一性校验、单位口径统一" },
    { title: "导入新系统", detail: "按映射规则批量落库" },
    { title: "对账", detail: "条数、金额、库存三方核对再签字" },
  ]
  return (
    <div
      className="w-full min-w-0 py-2"
      role="img"
      aria-label="数据迁移流程：旧系统或 Excel 的数据经字段映射、清洗转换与唯一性校验后导入新系统，最后对账；老数据质量决定上线后系统能不能用"
    >
      <div className="mx-auto flex max-w-sm flex-col">
        {steps.map((s, i) => (
          <div key={s.title} className="flex flex-col items-center">
            {i > 0 && <span className="py-0.5 text-sm font-bold text-primary" aria-hidden>↓</span>}
            <div className="w-full rounded-xl border-2 border-border bg-card px-3 py-1.5 text-center shadow-sm">
              <span className="text-xs font-bold text-foreground">{s.title}</span>
              <span className="text-xs text-muted-foreground"> · {s.detail}</span>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        脏数据搬进新系统还是脏——老数据质量直接决定上线后能不能用
      </p>
    </div>
  )
}
