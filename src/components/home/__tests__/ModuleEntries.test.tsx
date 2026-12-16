// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { ModuleEntries } from "../ModuleEntries"

afterEach(() => cleanup())

describe("ModuleEntries 游戏站外链", () => {
  it("像素游戏站卡片新窗口打开外链且标注需密码", () => {
    render(
      <ModuleEntries
        reviewCount={0}
        interviewCount={0}
        factoryCount={0}
        opsCount={0}
        dbCount={0}
        careerCount={0}
        deliveryCount={0}
        sandboxUnlocked={false}
        onGlossary={vi.fn()}
        onInterview={vi.fn()}
        onFactoryTypes={vi.fn()}
        onOpsTraining={vi.fn()}
        onDbTraining={vi.fn()}
        onCareerPrep={vi.fn()}
        onDelivery={vi.fn()}
        onSandbox={vi.fn()}
      />
    )
    const link = screen.getByRole("link", { name: /实施人生 · 像素游戏站/ })
    expect(link.getAttribute("href")).toBe("https://fkr.kdns.fr")
    expect(link.getAttribute("target")).toBe("_blank")
    expect(link.getAttribute("rel")).toContain("noopener")
    expect(screen.getByText("私人站 · 需密码")).toBeTruthy()
  })
})
