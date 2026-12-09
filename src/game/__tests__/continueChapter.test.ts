import { describe, expect, it } from "vitest"
import { CHAPTERS, buildDefaultProgress } from "@/content/chapters"
import { getContinueChapter } from "@/game/continueChapter"

describe("getContinueChapter", () => {
  it("新存档从第一章开始", () => {
    const progress = buildDefaultProgress()
    expect(getContinueChapter(CHAPTERS, progress.chapter_status)?.id).toBe(1)
  })

  it("通关后继续到下一章，而不是从已通关的第一章重来", () => {
    const state = { "1": "cleared" as const, "2": "open" as const }
    expect(getContinueChapter(CHAPTERS, state)?.id).toBe(2)
  })

  it("跳过已通关章节，找最早尚未通关的可玩章节", () => {
    const state = { "1": "cleared" as const, "2": "cleared" as const, "3": "open" as const }
    expect(getContinueChapter(CHAPTERS, state)?.id).toBe(3)
  })

  it("第五章已开放，但新存档仍需通关前置章节后才解锁", () => {
    const progress = buildDefaultProgress()
    expect(CHAPTERS.find((chapter) => chapter.id === 5)?.playable).toBe(true)
    expect(progress.chapter_status["5"]).toBe("locked")
    expect(getContinueChapter(CHAPTERS, progress.chapter_status)?.id).toBe(1)
  })

  it("所有已开放玩法通关后回到最后一章", () => {
    const state = { "1": "cleared" as const, "2": "cleared" as const, "3": "cleared" as const, "4": "cleared" as const, "5": "cleared" as const, "7": "locked" as const }
    expect(getContinueChapter(CHAPTERS, state)?.id).toBe(5)
  })

  it("第七章是可玩章节，通关第五章后解锁并成为继续入口", () => {
    expect(CHAPTERS.find((chapter) => chapter.id === 7)?.playable).toBe(true)
    const progress = buildDefaultProgress()
    expect(progress.chapter_status["7"]).toBe("locked")
    const state = { "1": "cleared" as const, "2": "cleared" as const, "3": "cleared" as const, "4": "cleared" as const, "5": "cleared" as const, "7": "open" as const }
    expect(getContinueChapter(CHAPTERS, state)?.id).toBe(7)
  })

  it("第七章通关后回到第七章", () => {
    const state = { "1": "cleared" as const, "2": "cleared" as const, "3": "cleared" as const, "4": "cleared" as const, "5": "cleared" as const, "7": "cleared" as const }
    expect(getContinueChapter(CHAPTERS, state)?.id).toBe(7)
  })
})
