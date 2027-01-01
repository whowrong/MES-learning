// 内容质量红线测试（跑在真实内容文件上，加新题自动把关）：
// 1. 题干不得出现答案术语的字样（漏答案）
// 2. 每题必须有完整三句话讲解
// 3. match 的 answer 必须在 concepts 里、quiz/fill 的 answer 必须在 options 里
// 4. term_ids / story 标注引用的术语必须在术语库里存在
// 关卡文件用 import.meta.glob 自动发现：以后加 chN.json 无需改本测试。
import { describe, expect, it } from "vitest"
import termsRaw from "../../../public/content/terms.json"

const termText: Record<string, string> = {}
const termIds = new Set<string>()
for (const t of termsRaw.terms) {
  termText[t.id] = t.term
  termIds.add(t.id)
}

const levelModules = import.meta.glob("../../../public/content/levels/ch*.json", { eager: true })

interface AnyStage {
  id: string
  type: string
  perRound?: number
  intro?: string
  concepts?: string[]
  quotes?: Array<{ id: string; text: string; answer: string; term_ids: string[]; feedback: Record<string, string> }>
  questions?: Array<{ id: string; prompt: string; options: Array<{ id: string; text: string }>; answer: string; term_ids: string[]; feedback: Record<string, string> }>
}

const levels = Object.entries(levelModules)
  .map(([file, mod]) => {
    const level = (mod as { default: { chapter: number; stages: AnyStage[]; story: string[] } }).default
    return { file, level }
  })
  .sort((a, b) => a.level.chapter - b.level.chapter)

describe("内容红线：题干不漏答案", () => {
  for (const { level } of levels) {
    for (const st of level.stages) {
      if (st.type === "match") {
        for (const q of st.quotes ?? []) {
          it(`ch${level.chapter} ${q.id} 题干不含答案术语字样`, () => {
            const answer = termText[q.answer]
            expect(answer, `${q.id} 的答案术语不在术语库`).toBeTruthy()
            expect(q.text.includes(answer), `${q.id} 题干漏答案「${answer}」: ${q.text}`).toBe(false)
          })
        }
      }
      if (st.type === "quiz" || st.type === "fill") {
        for (const q of st.questions ?? []) {
          it(`ch${level.chapter} ${st.type}:${q.id} 题干不含正确选项字样`, () => {
            const opt = q.options.find((o) => o.id === q.answer)
            expect(opt, `${q.id} 的 answer 不在 options 里`).toBeTruthy()
            const stem = q.prompt.replace(/____/g, "")
            expect(stem.includes(opt!.text), `${q.id} 题干漏答案「${opt!.text}」: ${q.prompt}`).toBe(false)
          })
        }
      }
    }
  }
})

describe("ch4 工单与报工边界练习", () => {
  const chapter4 = levels.find(({ level }) => level.chapter === 4)?.level
  const question = chapter4?.stages.find((stage) => stage.id === "quiz")?.questions?.find((item) => item.id === "z12")

  it("用计划量与班次实绩区分工单、报工，并保留未解释差额", () => {
    expect(question).toBeTruthy()
    expect(question!.prompt).toContain("目标 100 件")
    expect(question!.prompt).toContain("合格 80 件、报废 5 件")
    const correct = question!.options.find((option) => option.id === question!.answer)
    expect(correct?.text).toContain("工单记录计划任务及目标量")
    expect(correct?.text).toContain("报工记录实际执行结果")
    expect(correct?.text).toContain("余下 15 件的去向还要核对")
  })
})

describe("内容红线：结构完整性", () => {
  for (const { level } of levels) {
    it(`ch${level.chapter} story 标注的术语都存在`, () => {
      for (const p of level.story) {
        for (const m of p.matchAll(/\{\{(\w+)\}\}/g)) {
          expect(termIds.has(m[0].slice(2, -2)), `story 引用了不存在的术语 ${m[0]}`).toBe(true)
        }
      }
    })
    for (const st of level.stages) {
      const items = st.type === "match" ? st.quotes ?? [] : st.questions ?? []
      for (const q of items) {
        it(`ch${level.chapter} ${st.id}:${q.id} 三句话讲解齐全且 term_ids 有效`, () => {
          expect(q.feedback?.factory, `${q.id} 缺 factory 讲解`).toBeTruthy()
          expect(q.feedback?.data, `${q.id} 缺 data 讲解`).toBeTruthy()
          expect(q.feedback?.consultant, `${q.id} 缺 consultant 讲解`).toBeTruthy()
          for (const tid of q.term_ids ?? []) {
            expect(termIds.has(tid), `${q.id} 引用了不存在的术语 ${tid}`).toBe(true)
          }
        })
      }
      if (st.type === "match") {
        it(`ch${level.chapter} ${st.id} intro 写明的概念个数与 concepts 实际个数一致`, () => {
          const m = (st.intro ?? "").match(/(\d+)\s*个概念/)
          if (m) {
            expect(Number(m[1]), `intro 写 ${m[1]} 个概念，concepts 实际 ${st.concepts!.length} 个`).toBe(st.concepts!.length)
          }
        })
        it(`ch${level.chapter} ${st.id} 所有 answer 都在 concepts 里`, () => {
          for (const q of st.quotes ?? []) {
            expect(st.concepts!.includes(q.answer), `${q.id} 的 answer ${q.answer} 不在 concepts`).toBe(true)
          }
          for (const c of st.concepts!) {
            expect(termIds.has(c), `概念 ${c} 不在术语库`).toBe(true)
          }
        })
      }
    }
  }
})

describe("内容红线：场景抉择选项长度不泄题", () => {
  // 2026-12-20 松本留言：抉择题「几乎全都可以三短一长选最长」。
  // 整改前 62 题中 58 题（94%）正确答案是唯一最长项、平均长 2.55 倍；
  // 整改后 25/62（40%）、平均长度比 1.01。本测试锁住不复发：
  // 干扰项必须是现场真有人会提的做法、长度与正确项同档。
  const quizQuestions = levels.flatMap(({ level }) =>
    level.stages
      .filter((st) => st.type === "quiz")
      .flatMap((st) => (st.questions ?? []).map((q) => ({ chapter: level.chapter, q }))),
  )

  it("正确答案不是系统性最长项（唯一最长占比 ≤ 45%）", () => {
    let longest = 0
    for (const { q } of quizQuestions) {
      const lens = q.options.map((o) => o.text.length)
      const ai = q.options.findIndex((o) => o.id === q.answer)
      if (lens[ai] === Math.max(...lens) && lens.filter((l) => l === lens[ai]).length === 1) longest++
    }
    expect(quizQuestions.length).toBeGreaterThan(0)
    expect(longest / quizQuestions.length).toBeLessThanOrEqual(0.45)
  })

  it("每题正确项长度与干扰项同档（长度比 ≤ 1.45，平均 ≤ 1.15）", () => {
    const ratios: number[] = []
    for (const { chapter, q } of quizQuestions) {
      const lens = q.options.map((o) => o.text.length)
      const ai = q.options.findIndex((o) => o.id === q.answer)
      const others = lens.filter((_, i) => i !== ai)
      const ratio = lens[ai] / (others.reduce((a, b) => a + b, 0) / others.length)
      ratios.push(ratio)
      expect(ratio, `ch${chapter} ${q.id} 正确项比干扰项长 ${ratio.toFixed(2)} 倍`).toBeLessThanOrEqual(1.45)
    }
    const mean = ratios.reduce((a, b) => a + b, 0) / ratios.length
    expect(mean).toBeLessThanOrEqual(1.15)
  })

  // 2027-01-01 每日检查实玩第5章发现反向偏差：正确项反而最短
  // （ch5 z5 正确项 14 字、干扰项 27-30 字），靠「选最短」也能蒙。
  // 全站扫描共 9 题（ch1 z6、ch5 z1/z3/z4/z5、ch7 q1/q2/q4/q5）已等长重写，
  // 整改后单题长度比最低 0.85、唯一最短 8/70。本测试锁住反向不复发。
  it("正确答案不是系统性最短项（唯一最短占比 ≤ 45%）", () => {
    let shortest = 0
    for (const { q } of quizQuestions) {
      const lens = q.options.map((o) => o.text.length)
      const ai = q.options.findIndex((o) => o.id === q.answer)
      if (lens[ai] === Math.min(...lens) && lens.filter((l) => l === lens[ai]).length === 1) shortest++
    }
    expect(shortest / quizQuestions.length).toBeLessThanOrEqual(0.45)
  })

  it("每题正确项不明显短于干扰项（长度比 ≥ 0.69，平均 ≥ 0.90）", () => {
    const ratios: number[] = []
    for (const { chapter, q } of quizQuestions) {
      const lens = q.options.map((o) => o.text.length)
      const ai = q.options.findIndex((o) => o.id === q.answer)
      const others = lens.filter((_, i) => i !== ai)
      const ratio = lens[ai] / (others.reduce((a, b) => a + b, 0) / others.length)
      ratios.push(ratio)
      expect(ratio, `ch${chapter} ${q.id} 正确项只有干扰项 ${ratio.toFixed(2)} 倍长`).toBeGreaterThanOrEqual(0.69)
    }
    const mean = ratios.reduce((a, b) => a + b, 0) / ratios.length
    expect(mean).toBeGreaterThanOrEqual(0.9)
  })
})

describe("各章连连看题库够鉴定避开原话", () => {
  // 2026-12-25 每日检查：第5章连连看池原 16 句、每局抽 12、真假鉴定抽 6，
  // 未见句只有 4 句，鉴定必然回填 2 句刚做过的原话（松本 2026-12-20 留言
  // 正是嫌鉴定重复连连看）。补 4 句到 20 后未见 8 句够抽。
  // 2026-12-26：第7章池原 14 句（未见 2 句，实测鉴定 6 题撞 4 题原话），
  // 补 6 句到 20；守卫扩到全章，锁住每章池子不缩水。
  for (const { level } of levels) {
    const match = level.stages.find((st) => st.type === "match")
    const judge = level.stages.find((st) => st.type === "judge")
    if (!match || !judge) continue
    it(`ch${level.chapter} match 池 ≥ 每局连连看 + 鉴定题量`, () => {
      expect(match.quotes?.length ?? 0).toBeGreaterThanOrEqual(
        (match.perRound ?? 12) + (judge.perRound ?? 6),
      )
    })
  }
})
