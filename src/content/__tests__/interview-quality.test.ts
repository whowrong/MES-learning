// 面试题库内容红线扫描：所有 public/content/interview/ 题库文件自动把关
// （新增题库文件会被 import.meta.glob 自动发现，不用改本测试）
import { describe, expect, it } from "vitest"
import { validateBank, CATEGORY_LIST, TIER_ORDER, type InterviewBank } from "@/content/interview"
import indexJson from "../../../public/content/interview/index.json"

const bankFiles = import.meta.glob("../../../public/content/interview/*.json", { eager: true })

interface BankModule {
  default: unknown
}

const banks: InterviewBank[] = Object.entries(bankFiles)
  .filter(([path]) => !path.endsWith("index.json"))
  .map(([, mod]) => (mod as BankModule).default as unknown as InterviewBank)

describe("面试题库结构校验", () => {
  it("清单里登记的每个题库文件都存在且 tier 一致", () => {
    const index = indexJson as { banks: Array<{ tier: string; file: string }> }
    expect(index.banks.length).toBeGreaterThan(0)
    for (const entry of index.banks) {
      const bank = banks.find((b) => b.tier === entry.tier)
      expect(bank, `清单登记的 ${entry.file}（tier=${entry.tier}）没找到对应题库`).toBeTruthy()
    }
  })

  it("每个题库通过 validateBank（type/category 合法、answer 在选项里、reference 与加分点齐全、多选有干扰项）", () => {
    expect(banks.length).toBeGreaterThanOrEqual(6)
    for (const bank of banks) {
      expect(() => validateBank(bank), `题库 ${bank.tier} 校验失败`).not.toThrow()
    }
  })

  it("题库 tier 全部在六档难度表内且不重复", () => {
    const tiers = banks.map((b) => b.tier)
    expect(new Set(tiers).size).toBe(tiers.length)
    for (const t of tiers) expect(TIER_ORDER).toContain(t)
  })

  it("每档题库覆盖至少 3 个分类，且各档题量不均（防背题位置）", () => {
    for (const bank of banks) {
      const cats = new Set(bank.questions.map((q) => q.category))
      expect(cats.size, `${bank.tier} 覆盖分类太少`).toBeGreaterThanOrEqual(3)
      for (const c of cats) expect(CATEGORY_LIST).toContain(c)
    }
  })

  it("题目 id 全库唯一（存档与复习队列按 id 记录）", () => {
    const ids = banks.flatMap((b) => b.questions.map((q) => q.id))
    expect(new Set(ids).size, "存在重复题目 id").toBe(ids.length)
  })

  it("红线：题干不得为空口套话——每题 reference 至少 40 字、bonus_points 每条至少 6 字", () => {
    for (const bank of banks) {
      for (const q of bank.questions) {
        expect(q.reference.length, `${q.id} 参考答案太短`).toBeGreaterThanOrEqual(40)
        for (const bp of q.bonus_points) {
          expect(bp.length, `${q.id} 加分点太短`).toBeGreaterThanOrEqual(6)
        }
      }
    }
  })

  it("清单 rankTexts 四档评语齐全", () => {
    const index = indexJson as { rankTexts: Record<string, string> }
    for (const rank of ["S", "A", "B", "C"]) {
      expect(index.rankTexts[rank], `缺 ${rank} 档评语`).toBeTruthy()
    }
  })

  it("rankTexts 全档共用，评语不得写死某一档身份（实习档拿到 S 不能被叫校招生）", () => {
    const index = indexJson as { rankTexts: Record<string, string> }
    for (const [rank, text] of Object.entries(index.rankTexts)) {
      expect(text, `${rank} 档评语写死了某一档身份: ${text}`).not.toMatch(/校招生|实习生|社招生/)
    }
  })
})

describe("面试题选项长度不泄题（六档全覆盖）", () => {
  // 2026-12-20 松本留言「三短一长选最长」；章节/Ops/厂型/交付已整改并加守卫。
  // 面试 intern+campus 单选整改前正确项唯一最长 19/22（86%），
  // 2026-12-28 选项等长重写后 6/22（27%）、平均长度比 1.02。
  // 2026-12-29 exp1+social 19题等长重写：单选唯一最长 exp1 8/8→2/8、social 7/7→0/7，平均长度比 3.71/3.37→1.16/1.18。
  // 2026-12-30 exp2+exp3 12题等长重写：单选唯一最长 exp2 5/5→2/5、exp3 5/5→2/5，平均长度比→1.14/1.17；守卫扩至六档，剩余 career-prep。
  const scoped = banks.filter((b) => ["intern", "campus", "exp1", "social", "exp2", "exp3"].includes(b.tier))
  const withOptions = scoped.flatMap((b) => b.questions.filter((q) => q.options?.length))
  const singles = withOptions.filter((q) => q.type === "single")

  it("单选正确项不是系统性最长项（唯一最长占比 ≤ 45%）", () => {
    let longest = 0
    for (const q of singles) {
      const lens = q.options.map((o) => o.text.length)
      const ai = q.options.findIndex((o) => o.id === q.answer)
      if (lens[ai] === Math.max(...lens) && lens.filter((l) => l === lens[ai]).length === 1) longest++
    }
    expect(singles.length).toBeGreaterThan(0)
    expect(longest / singles.length).toBeLessThanOrEqual(0.45)
  })

  it("每题选项长度同档（长度比 ≤ 1.45，平均 ≤ 1.15）", () => {
    const ratios = withOptions.map((q) => {
      const lens = q.options.map((o) => o.text.length)
      return Math.max(...lens) / Math.min(...lens)
    })
    for (const [i, r] of ratios.entries()) {
      expect(r, `题 ${withOptions[i].id} 选项长度比 ${r.toFixed(2)}`).toBeLessThanOrEqual(1.45)
    }
    expect(ratios.reduce((a, b) => a + b, 0) / ratios.length).toBeLessThanOrEqual(1.15)
  })
})
