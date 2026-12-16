// 选项顺序打乱：内容文件里正确答案位置高度集中（填空全第一项、抉择多第二项、
// Ops 决策全第一项），组卷时必须打乱选项，否则学习者靠位置蒙对而非业务判断。
import { describe, expect, it } from "vitest"
import { shuffleQuestionOptions } from "@/content/loader"
import { pickOpsQuestions, type OpsChoiceQuestion } from "@/content/opsTraining"

const opts = (...ids: string[]) => ids.map((id) => ({ id, text: id.toUpperCase() }))

describe("shuffleQuestionOptions", () => {
  it("四选项题：选项集合与答案不变，原题库对象不被改动", () => {
    const q = { id: "q1", answer: "o1", options: opts("o1", "o2", "o3", "o4") }
    for (let i = 0; i < 50; i++) {
      const out = shuffleQuestionOptions(q)
      expect(out.answer).toBe("o1")
      expect(out.options.map((o) => o.id).sort()).toEqual(["o1", "o2", "o3", "o4"])
    }
    expect(q.options.map((o) => o.id)).toEqual(["o1", "o2", "o3", "o4"])
  })

  it("正确答案位置不再恒定在第一项", () => {
    const q = { id: "q1", answer: "o1", options: opts("o1", "o2", "o3", "o4") }
    const positions = new Set(
      Array.from({ length: 80 }, () => shuffleQuestionOptions(q).options.findIndex((o) => o.id === "o1")),
    )
    expect(positions.size).toBeGreaterThan(1)
  })

  it("判断题两项（对/错）与无选项题保持原样", () => {
    const judge = { id: "j1", answer: "yes", options: opts("yes", "no") }
    expect(shuffleQuestionOptions(judge)).toBe(judge)
    const short = { id: "s1", answer: "", options: [] as { id: string; text: string }[] }
    expect(shuffleQuestionOptions(short)).toBe(short)
  })
})

describe("pickOpsQuestions", () => {
  it("决策题组卷后每题选项被打乱且答案 id 仍在选项中", () => {
    const qs = Array.from({ length: 8 }, (_, i) => ({
      id: `q${i}`,
      prompt: "题干",
      options: opts("o1", "o2", "o3", "o4"),
      answer: "o1",
    })) as unknown as OpsChoiceQuestion[]
    const picked = pickOpsQuestions(qs, 0)
    expect(picked).toHaveLength(8)
    for (const q of picked) {
      expect(q.options.map((o) => o.id).sort()).toEqual(["o1", "o2", "o3", "o4"])
      expect(q.options.some((o) => o.id === q.answer)).toBe(true)
    }
    // 8 题答案全在第一项的概率应被打乱打破（原样概率 (1/4)^8 可忽略）
    expect(picked.some((q) => q.options[0].id !== "o1")).toBe(true)
  })
})
