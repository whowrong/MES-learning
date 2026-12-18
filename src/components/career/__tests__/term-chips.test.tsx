// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { CareerQuizCard } from "../CareerQuizCard"
import { DeliveryCardsPanel } from "@/components/delivery/DeliveryCardsPanel"
import type { TermDef } from "@/content/loader"

afterEach(() => cleanup())

const terms: Record<string, TermDef> = {
  go_live: {
    id: "go_live",
    term: "上线切换",
    dialect: "",
    definition: "",
    example: "",
    knowledge_id: "K10",
  },
  oper_manual: {
    id: "oper_manual",
    term: "操作手册",
    dialect: "",
    definition: "",
    example: "",
    knowledge_id: "K9",
  },
}

describe("术语标签显示中文名而非英文 id", () => {
  it("答题卡判题后术语标签是中文名，点击仍传 id", () => {
    const onOpenTerm = vi.fn()
    render(
      <CareerQuizCard
        view={{
          index: 0,
          total: 1,
          question: {
            id: "q1",
            type: "single",
            prompt: "割接窗口怎么守？",
            options: [
              { id: "o1", text: "定死截止点" },
              { id: "o2", text: "边跑边改" },
            ],
            answer: "o1",
            reference: "截止点定死，数据才不打架。",
            bonus_points: [],
            term_ids: ["go_live"],
            source_hint: "交付闭环",
          },
          options: [
            { id: "o1", text: "定死截止点" },
            { id: "o2", text: "边跑边改" },
          ],
          selected: ["o1"],
          judged: true,
          judgedCorrect: true,
        }}
        onPick={() => {}}
        onSubmit={() => {}}
        onNext={() => {}}
        onOpenTerm={onOpenTerm}
        terms={terms}
      />,
    )
    expect(screen.queryByText("go_live")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "上线切换" }))
    expect(onOpenTerm).toHaveBeenCalledWith("go_live")
  })

  it("交付讲解卡术语标签是中文名；术语表缺失时回退 id 不白屏", () => {
    const card = {
      id: "c1",
      title: "操作手册怎么写",
      summary: "按岗位分册",
      points: ["一步一图"],
      pitfalls: [],
      knowledge_ids: ["K9-11"],
      term_ids: ["oper_manual", "unknown_term"],
    }
    render(
      <DeliveryCardsPanel
        cards={[card]}
        moduleName="上线陪产 · 交付闭环"
        subtitle=""
        intro=""
        knowledgeIds={[]}
        onOpenTerm={() => {}}
        onNext={() => {}}
        terms={terms}
      />,
    )
    expect(screen.getByRole("button", { name: "操作手册" })).toBeTruthy()
    expect(screen.queryByText("oper_manual")).toBeNull()
    expect(screen.getByRole("button", { name: "unknown_term" })).toBeTruthy()
  })
})
