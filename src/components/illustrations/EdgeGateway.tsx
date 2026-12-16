// 工业网关数据流：PLC/传感器协议经网关转换映射成 MES 标签，断网缓存续传
export function EdgeGateway() {
  return (
    <div
      className="w-full min-w-0 py-2"
      role="img"
      aria-label="工业网关数据流：PLC 与传感器用 Modbus、西门子 S7、PROFINET 等协议把数据给产线侧网关，网关做协议转换、点位映射、缓存与断网续传，再把标签名数据送进 MES"
    >
      <div className="flex min-w-0 flex-wrap items-stretch justify-center gap-1.5 text-center">
        <div className="min-w-0 flex-1 basis-24 rounded-xl border-2 border-border bg-card px-2 py-2 shadow-sm">
          <p className="text-xs font-bold text-foreground">PLC · 传感器</p>
          <p className="mt-0.5 text-[11px] leading-4 text-muted-foreground">Modbus / S7 / PROFINET</p>
        </div>
        <span className="self-center text-sm font-bold text-primary" aria-hidden>→</span>
        <div className="min-w-0 flex-1 basis-28 rounded-xl border-2 border-primary bg-primary/15 px-2 py-2 shadow-sm">
          <p className="text-xs font-bold text-foreground">工业网关</p>
          <p className="mt-0.5 text-[11px] leading-4 text-muted-foreground">协议转换 · 点位映射 · 缓存续传</p>
        </div>
        <span className="self-center text-sm font-bold text-primary" aria-hidden>→</span>
        <div className="min-w-0 flex-1 basis-24 rounded-xl border-2 border-border bg-card px-2 py-2 shadow-sm">
          <p className="text-xs font-bold text-foreground">MES</p>
          <p className="mt-0.5 text-[11px] leading-4 text-muted-foreground">按标签名收数</p>
        </div>
      </div>
      <div className="mx-auto mt-3 flex max-w-sm flex-wrap items-center justify-center gap-1.5 text-center">
        <span className="rounded-lg bg-muted px-2 py-1 font-mono text-[11px] font-bold text-foreground">寄存器 D100 = 1235</span>
        <span className="text-xs font-bold text-primary" aria-hidden>映射成</span>
        <span className="rounded-lg bg-primary/15 px-2 py-1 font-mono text-[11px] font-bold text-foreground">A3-PLC-01.温度</span>
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        网关是现场的翻译官；断网先缓存、恢复续传，数据不丢
      </p>
    </div>
  )
}
