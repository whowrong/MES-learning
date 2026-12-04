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
