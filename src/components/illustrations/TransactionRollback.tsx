import { Check, X } from "lucide-react"

// 事务：扣减库存 + 写台账放进同一个事务，要么一起提交，要么整体回滚
export function TransactionRollback() {
  return (
    <div
      className="w-full min-w-0 py-2"
      role="img"
      aria-label="事务：扣减库存与写台账放进同一个事务，两步都成功就提交，任一步失败就整体回滚，不留半截数据"
    >
      <div className="rounded-xl border-2 border-border bg-card px-3 py-2 text-center shadow-sm">
        <p className="text-xs text-muted-foreground">一个事务</p>
        <p className="text-xs font-bold text-foreground">扣减库存 + 写台账</p>
      </div>
      <div className="mt-2 grid min-w-0 grid-cols-2 gap-2">
        <div className="min-w-0 rounded-xl border-2 border-primary bg-primary/15 px-2 py-2 text-center shadow-sm">
          <p className="flex items-center justify-center gap-1 text-xs font-bold text-foreground">
            <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden />
            两步都成功
          </p>
          <p className="mt-1 font-mono text-sm font-bold text-foreground">COMMIT 提交</p>
          <p className="mt-0.5 text-xs text-muted-foreground">数据落定</p>
        </div>
        <div className="min-w-0 rounded-xl border-2 border-destructive/40 bg-destructive/10 px-2 py-2 text-center shadow-sm">
          <p className="flex items-center justify-center gap-1 text-xs font-bold text-foreground">
            <X className="h-4 w-4 shrink-0 text-destructive" aria-hidden />
            任一步失败
          </p>
          <p className="mt-1 font-mono text-sm font-bold text-foreground">ROLLBACK 回滚</p>
          <p className="mt-0.5 text-xs text-muted-foreground">不留半截数据</p>
        </div>
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        扣减库存与写台账必须放进同一个事务——中途失败整体回滚，避免留下半截数据
      </p>
    </div>
  )
}
