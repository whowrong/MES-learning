// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { StoryIntro } from "../StoryIntro"
import type { LevelDef, TermDef } from "@/content/loader"

afterEach(cleanup)

describe("第五章记忆图布局", () => {
  it("显示三张不依赖横向挤压的记忆图，并让卡片在窄屏可收缩", () => {
    const terms = Object.fromEntries(
      [
        ["inventory", "inventory_count", "库存"],
        ["lot_batch", "batch_trace", "批次追溯"],
        ["rework", "rework_loop", "返工"],
      ].map(([id, illustration, term]) => [
        id,
        { id, illustration, term, dialect: "", definition: "", example: "", knowledge_id: "" } satisfies TermDef,
      ]),
    ) as Record<string, TermDef>
    const level = { chapter: 5, title: "质量与库存", story: ["测试剧情"], stages: [] } as unknown as LevelDef

    const { container } = render(
      <StoryIntro
        level={level}
        terms={terms}
        storyIdx={0}
        storyTotal={1}
        onNext={() => undefined}
        onOpenTerm={() => undefined}
      />,
    )

    expect(screen.getByRole("img", { name: /库存账实对照/ })).toBeTruthy()
    expect(screen.getByRole("img", { name: /批次追溯链/ })).toBeTruthy()
    expect(screen.getByRole("img", { name: /返工回环/ })).toBeTruthy()
    expect(container.querySelector(".sm\\:grid-cols-2.xl\\:grid-cols-3")).toBeTruthy()
    expect(container.querySelectorAll("article.min-w-0.overflow-hidden")).toHaveLength(3)
  })
})

describe("第二章记忆图", () => {
  it("显示一物两码、计量单位口径、数据清洗三张图，串起洗账主线", () => {
    const terms = Object.fromEntries(
      [
        ["one_item_two_codes", "duplicate_codes", "一物两码"],
        ["unit_mixed", "unit_mismatch", "计量单位口径"],
        ["data_cleaning", "data_cleaning", "数据清洗"],
      ].map(([id, illustration, term]) => [
        id,
        { id, illustration, term, dialect: "", definition: "", example: "", knowledge_id: "" } satisfies TermDef,
      ]),
    ) as Record<string, TermDef>
    const level = { chapter: 2, title: "静态数据与脏数据", story: ["测试剧情"], stages: [] } as unknown as LevelDef

    const { container } = render(
      <StoryIntro level={level} terms={terms} storyIdx={0} storyTotal={1} onNext={() => undefined} onOpenTerm={() => undefined} />,
    )

    expect(screen.getByText("本章记忆图")).toBeTruthy()
    expect(screen.getByRole("img", { name: /一物两码示意/ })).toBeTruthy()
    expect(screen.getByRole("img", { name: /单位断链示意/ })).toBeTruthy()
    expect(screen.getByRole("img", { name: /数据清洗/ })).toBeTruthy()
    expect(screen.getByText("先并码：一物一码")).toBeTruthy()
    expect(container.querySelectorAll("article.min-w-0.overflow-hidden")).toHaveLength(3)
  })
})

describe("第三章记忆图", () => {
  it("显示物料主档、BOM、工艺路线三张图，串起建模主线", () => {
    const terms = Object.fromEntries(
      [
        ["material_master", "master_data_hub", "物料主档"],
        ["bom", "bom_tree", "物料清单 BOM"],
        ["process_route", "route_flow", "工艺路线"],
      ].map(([id, illustration, term]) => [
        id,
        { id, illustration, term, dialect: "", definition: "", example: "", knowledge_id: "" } satisfies TermDef,
      ]),
    ) as Record<string, TermDef>
    const level = { chapter: 3, title: "建模与配置", story: ["测试剧情"], stages: [] } as unknown as LevelDef

    const { container } = render(
      <StoryIntro level={level} terms={terms} storyIdx={0} storyTotal={1} onNext={() => undefined} onOpenTerm={() => undefined} />,
    )

    expect(screen.getByText("本章记忆图")).toBeTruthy()
    expect(screen.getByRole("img", { name: /主数据枢纽图/ })).toBeTruthy()
    expect(screen.getByRole("img", { name: /BOM 树/ })).toBeTruthy()
    expect(screen.getByRole("img", { name: /^工艺路线：切割/ })).toBeTruthy()
    expect(screen.getByText("先落户：物料主档")).toBeTruthy()
    expect(screen.getByText("最后铺成一条路")).toBeTruthy()
    expect(container.querySelectorAll("article.min-w-0.overflow-hidden")).toHaveLength(3)
  })
})

describe("第四章记忆图", () => {
  it("显示派工、合格率、倒冲三张图，串起执行主线", () => {
    const terms = Object.fromEntries(
      [
        ["dispatch", "dispatch_board", "派工单"],
        ["yield_rate", "yield_funnel", "合格率"],
        ["backflush", "backflush_flow", "倒冲扣料"],
      ].map(([id, illustration, term]) => [
        id,
        { id, illustration, term, dialect: "", definition: "", example: "", knowledge_id: "" } satisfies TermDef,
      ]),
    ) as Record<string, TermDef>
    const level = { chapter: 4, title: "执行与报工", story: ["测试剧情"], stages: [] } as unknown as LevelDef

    const { container } = render(
      <StoryIntro
        level={level}
        terms={terms}
        storyIdx={0}
        storyTotal={1}
        onNext={() => undefined}
        onOpenTerm={() => undefined}
      />,
    )

    expect(screen.getByText("本章记忆图")).toBeTruthy()
    expect(screen.getByRole("img", { name: /派工示意/ })).toBeTruthy()
    expect(screen.getByRole("img", { name: /产出漏斗/ })).toBeTruthy()
    expect(screen.getByRole("img", { name: /倒冲扣料算式/ })).toBeTruthy()
    expect(container.querySelectorAll("article.min-w-0.overflow-hidden")).toHaveLength(3)
  })

  it("未配置记忆图的章节不显示记忆图区块", () => {
    const level = { chapter: 1, title: "调研认知", story: ["测试剧情"], stages: [] } as unknown as LevelDef
    render(
      <StoryIntro level={level} terms={{}} storyIdx={0} storyTotal={1} onNext={() => undefined} onOpenTerm={() => undefined} />,
    )
    expect(screen.queryByText("本章记忆图")).toBeNull()
  })
})

describe("第七章记忆图", () => {
  it("显示 REST API、遥测数据、Webhook 三张图，串起接口联调主线", () => {
    const terms = Object.fromEntries(
      [
        ["rest_api", "api_request_flow", "REST API"],
        ["telemetry", "telemetry_check", "遥测数据"],
        ["webhook", "data_fetch_modes", "Webhook"],
      ].map(([id, illustration, term]) => [
        id,
        { id, illustration, term, dialect: "", definition: "", example: "", knowledge_id: "" } satisfies TermDef,
      ]),
    ) as Record<string, TermDef>
    const level = { chapter: 7, title: "写接口搞二次开发", story: ["测试剧情"], stages: [] } as unknown as LevelDef

    const { container } = render(
      <StoryIntro level={level} terms={terms} storyIdx={0} storyTotal={1} onNext={() => undefined} onOpenTerm={() => undefined} />,
    )

    expect(screen.getByText("本章记忆图")).toBeTruthy()
    expect(screen.getByRole("img", { name: /一次接口调用的旅程/ })).toBeTruthy()
    expect(screen.getByRole("img", { name: /遥测三核对/ })).toBeTruthy()
    expect(screen.getByRole("img", { name: /三路取数对照/ })).toBeTruthy()
    expect(screen.getByText("先调通：带凭证发请求")).toBeTruthy()
    expect(screen.getByText("再核对：新鲜、状态、对数")).toBeTruthy()
    expect(container.querySelectorAll("article.min-w-0.overflow-hidden")).toHaveLength(3)
  })
})

describe("开场剧情操作区", () => {
  const terms = Object.fromEntries(
    [
      ["inventory", "inventory_count", "库存"],
      ["lot_batch", "batch_trace", "批次追溯"],
      ["rework", "rework_loop", "返工"],
    ].map(([id, illustration, term]) => [
      id,
      { id, illustration, term, dialect: "", definition: "", example: "", knowledge_id: "" } satisfies TermDef,
    ]),
  ) as Record<string, TermDef>
  const level = { chapter: 5, title: "质量与库存", story: ["剧情一", "剧情二", "剧情三"], stages: [] } as unknown as LevelDef

  it("继续按钮吸底：操作区带 sticky bottom-0 常驻可见", () => {
    const { container } = render(
      <StoryIntro level={level} terms={terms} storyIdx={1} storyTotal={3} onNext={() => undefined} onOpenTerm={() => undefined} />,
    )
    expect(screen.getByRole("button", { name: "继续" })).toBeTruthy()
    expect(container.querySelector(".sticky.bottom-0")).toBeTruthy()
  })

  it("传入 onBack 时左上角显示返回按钮，点击回章节地图", () => {
    const onBack = vi.fn()
    render(
      <StoryIntro level={level} terms={terms} storyIdx={0} storyTotal={3} onNext={() => undefined} onOpenTerm={() => undefined} onBack={onBack} />,
    )
    const back = screen.getByRole("button", { name: "返回" })
    expect(back).toBeTruthy()
    // 返回按钮与“开场剧情”在同一行（卡片左上角）
    expect(back.closest("div")).toBe(screen.getByText(/开场剧情/))
    fireEvent.click(back)
    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it("不传 onBack 时不显示返回按钮", () => {
    render(
      <StoryIntro level={level} terms={terms} storyIdx={0} storyTotal={3} onNext={() => undefined} onOpenTerm={() => undefined} />,
    )
    expect(screen.queryByRole("button", { name: "返回" })).toBeNull()
  })
})
