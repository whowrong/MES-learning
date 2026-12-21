// @vitest-environment jsdom
// 新增讲解图渲染冒烟：每张图都能正常渲染，且带 role="img" 与可读标签
import { afterEach, describe, expect, it } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import type { ComponentType } from "react"
import { ErpMesWms } from "../ErpMesWms"
import { MrpExplosion } from "../MrpExplosion"
import { OrderToShipFlow } from "../OrderToShipFlow"
import { ShortageCalc } from "../ShortageCalc"
import { JoinVenn } from "../JoinVenn"
import { TransactionRollback } from "../TransactionRollback"
import { DataCleaning } from "../DataCleaning"
import { BottleneckLine } from "../BottleneckLine"
import { InventoryAccuracy } from "../InventoryAccuracy"
import { MasterDataHub } from "../MasterDataHub"
import { SqlIndex } from "../SqlIndex"
import { SlowQuery } from "../SlowQuery"
import { DataMigration } from "../DataMigration"
import { EdgeGateway } from "../EdgeGateway"
import { RequirementTier } from "../RequirementTier"
import { BlueprintGoLive } from "../BlueprintGoLive"
import { TelemetryCheck } from "../TelemetryCheck"

afterEach(cleanup)

const CASES: Array<{ name: string; Component: ComponentType; label: RegExp; text: RegExp }> = [
  { name: "ErpMesWms", Component: ErpMesWms, label: /ERP、MES、WMS 三系统分工/, text: /制造执行系统/ },
  { name: "MrpExplosion", Component: MrpExplosion, label: /MRP 逐层展开/, text: /净需求 44 个轴承/ },
  { name: "OrderToShipFlow", Component: OrderToShipFlow, label: /订单到发货全流程/, text: /发货开票/ },
  { name: "ShortageCalc", Component: ShortageCalc, label: /缺料分析/, text: /还差 200 个脚垫/ },
  { name: "JoinVenn", Component: JoinVenn, label: /多表关联 JOIN 韦恩图/, text: /左表全保留/ },
  { name: "TransactionRollback", Component: TransactionRollback, label: /事务/, text: /ROLLBACK 回滚/ },
  { name: "DataCleaning", Component: DataCleaning, label: /数据清洗/, text: /编码统一/ },
  { name: "BottleneckLine", Component: BottleneckLine, label: /产线瓶颈/, text: /灌装/ },
  { name: "InventoryAccuracy", Component: InventoryAccuracy, label: /库存准确率公式/, text: /188 ÷ 200 = 94%/ },
  { name: "MasterDataHub", Component: MasterDataHub, label: /主数据枢纽图/, text: /一切账的底账/ },
  { name: "SqlIndex", Component: SqlIndex, label: /索引对比/, text: /目录直达/ },
  { name: "SlowQuery", Component: SlowQuery, label: /慢查询排查/, text: /EXPLAIN 看扫描行数/ },
  { name: "DataMigration", Component: DataMigration, label: /数据迁移流程/, text: /统一补零/ },
  { name: "EdgeGateway", Component: EdgeGateway, label: /工业网关数据流/, text: /现场的翻译官/ },
  { name: "RequirementTier", Component: RequirementTier, label: /需求分级三档/, text: /先做能上线的/ },
  { name: "BlueprintGoLive", Component: BlueprintGoLive, label: /从实施蓝图到上线切换/, text: /备好回滚/ },
  { name: "TelemetryCheck", Component: TelemetryCheck, label: /遥测三核对/, text: /先新鲜、再状态、后对数/ },
]

describe("新增讲解图渲染", () => {
  for (const { name, Component, label, text } of CASES) {
    it(`${name} 渲染出图与关键文案`, () => {
      render(<Component />)
      expect(screen.getByRole("img", { name: label })).toBeTruthy()
      expect(screen.getByText(text)).toBeTruthy()
    })
  }
})
