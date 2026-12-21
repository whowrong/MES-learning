// 讲解图注册表：术语卡按 illustration 字段取图，加新图在这里登记
import type { ComponentType } from "react"
import { BomTree } from "./BomTree"
import { RouteFlow } from "./RouteFlow"
import { BackflushFlow } from "./BackflushFlow"
import { WorkOrderStates } from "./WorkOrderStates"
import { YieldFunnel } from "./YieldFunnel"
import { WipLevel } from "./WipLevel"
import { InventoryCount } from "./InventoryCount"
import { LossRateBar } from "./LossRateBar"
import { DispatchBoard } from "./DispatchBoard"
import { UnitMismatch } from "./UnitMismatch"
import { DuplicateCodes } from "./DuplicateCodes"
import { CalendarStrip } from "./CalendarStrip"
import { TaktLine } from "./TaktLine"
import { BatchTrace } from "./BatchTrace"
import { ReworkLoop } from "./ReworkLoop"
import { ShiftRotation } from "./ShiftRotation"
import { ErpMesWms } from "./ErpMesWms"
import { MrpExplosion } from "./MrpExplosion"
import { OrderToShipFlow } from "./OrderToShipFlow"
import { ShortageCalc } from "./ShortageCalc"
import { JoinVenn } from "./JoinVenn"
import { TransactionRollback } from "./TransactionRollback"
import { DataCleaning } from "./DataCleaning"
import { BottleneckLine } from "./BottleneckLine"
import { ApiRequestFlow } from "./ApiRequestFlow"
import { DataFetchModes } from "./DataFetchModes"
import { InventoryAccuracy } from "./InventoryAccuracy"
import { MasterDataHub } from "./MasterDataHub"
import { SqlIndex } from "./SqlIndex"
import { SlowQuery } from "./SlowQuery"
import { DataMigration } from "./DataMigration"
import { EdgeGateway } from "./EdgeGateway"
import { RequirementTier } from "./RequirementTier"
import { BlueprintGoLive } from "./BlueprintGoLive"
import { TelemetryCheck } from "./TelemetryCheck"

export const ILLUSTRATIONS: Record<string, ComponentType> = {
  bom_tree: BomTree,
  route_flow: RouteFlow,
  backflush_flow: BackflushFlow,
  work_order_states: WorkOrderStates,
  yield_funnel: YieldFunnel,
  wip_level: WipLevel,
  inventory_count: InventoryCount,
  loss_rate_bar: LossRateBar,
  dispatch_board: DispatchBoard,
  unit_mismatch: UnitMismatch,
  duplicate_codes: DuplicateCodes,
  calendar_strip: CalendarStrip,
  takt_line: TaktLine,
  batch_trace: BatchTrace,
  rework_loop: ReworkLoop,
  shift_rotation: ShiftRotation,
  erp_mes_wms: ErpMesWms,
  mrp_explosion: MrpExplosion,
  order_to_ship_flow: OrderToShipFlow,
  shortage_calc: ShortageCalc,
  join_venn: JoinVenn,
  transaction_rollback: TransactionRollback,
  data_cleaning: DataCleaning,
  bottleneck_line: BottleneckLine,
  api_request_flow: ApiRequestFlow,
  data_fetch_modes: DataFetchModes,
  inventory_accuracy: InventoryAccuracy,
  master_data_hub: MasterDataHub,
  sql_index: SqlIndex,
  slow_query: SlowQuery,
  data_migration: DataMigration,
  edge_gateway_flow: EdgeGateway,
  requirement_tier: RequirementTier,
  blueprint_go_live: BlueprintGoLive,
  telemetry_check: TelemetryCheck,
}

export {
  BomTree,
  RouteFlow,
  BackflushFlow,
  WorkOrderStates,
  YieldFunnel,
  WipLevel,
  InventoryCount,
  LossRateBar,
  DispatchBoard,
  UnitMismatch,
  DuplicateCodes,
  CalendarStrip,
  TaktLine,
  BatchTrace,
  ReworkLoop,
  ShiftRotation,
  ErpMesWms,
  MrpExplosion,
  OrderToShipFlow,
  ShortageCalc,
  JoinVenn,
  TransactionRollback,
  DataCleaning,
  BottleneckLine,
  InventoryAccuracy,
  MasterDataHub,
  SqlIndex,
  SlowQuery,
  DataMigration,
  EdgeGateway,
  RequirementTier,
  BlueprintGoLive,
  TelemetryCheck,
}
export { ProjectLifecycle } from "./ProjectLifecycle"
export { FactoryShape } from "./FactoryShape"
