// @vitest-environment jsdom
// 首页登录后自动重读存档（2026-12-06）：
// 未登录打开首页时读存档会 401，首页挂“存档读取失败”；登录成功后应自动重读，
// 而不是一直挂着失败提示等用户手动点“重试”或刷新。
// 断言风格沿用 progress-isolation.test.tsx：直接读 useHome 返回的状态，不用 jest-dom。
import { afterEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, render, waitFor } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import type { ReactNode } from "react"
import { pb } from "@/lib/pb"
import { useHome } from "../useHome"
import { HomePage } from "../HomePage"

const FAIL_TEXT = "存档读取失败，当前按新游戏展示；点击右上角按钮可重试。"

const savedRecord = {
  id: "rec-marin",
  user: "982plwg0mksh3cz",
  chapter_status: { "1": "cleared", "2": "open", "3": "locked", "4": "locked", "5": "locked", "6": "locked" },
}

function jsonRes(data: unknown, ok = true, status = 200): Response {
  return { ok, status, json: async () => data } as unknown as Response
}

/** 未登录时读存档 401；登录后由测试把返回值切成已有存档。 */
let progressResponse: Response = jsonRes({}, false, 401)
let progressCalls = 0

function installFetchMock() {
  progressCalls = 0
  const fetchMock = vi.fn(async (input: unknown) => {
    const url = String(input)
    if (url.includes("/api/player_progress")) {
      progressCalls += 1
      return progressResponse
    }
    if (url.includes("/api/site_feedback")) return jsonRes({ items: [] })
    throw new Error(`测试里出现意料之外的请求: ${url}`)
  })
  vi.stubGlobal("fetch", fetchMock)
}

let latest: ReturnType<typeof useHome>

function Harness() {
  const p = useHome()
  latest = p
  return <HomePage {...p} />
}

function renderHome() {
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={["/"]}>{children}</MemoryRouter>
  )
  return render(<Harness />, { wrapper: Wrapper })
}

// jsdom 没有 IntersectionObserver，首页仪表盘的 CountUp（motion useInView）需要它。
// 直接挂 globalThis（不用 vi.stubGlobal，否则 afterEach 的 unstubAllGlobals 会把它清掉）。
class MockIntersectionObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
if (typeof globalThis.IntersectionObserver === "undefined") {
  globalThis.IntersectionObserver = MockIntersectionObserver as unknown as typeof IntersectionObserver
}

// authStore.isValid 会按 JWT 的 exp 校验 token；"test-token" 这种非 JWT 会被判过期，
// 所以登录模拟要用一个带未来 exp 的 JWT 形 token。
function fakeJwt(): string {
  const payload = btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 }))
  return `eyJhbGciOiJIUzI1NiJ9.${payload}.sig`
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  pb.authStore.clear()
  progressResponse = jsonRes({}, false, 401)
})

describe("首页登录后自动重读存档", () => {
  it("未登录 401 后登录成功，失败提示消失并应用已保存的章节状态", async () => {
    installFetchMock()
    renderHome()

    await waitFor(() => expect(latest.loadError).toBe(FAIL_TEXT), { timeout: 3000 })
    expect(latest.chapterState["1"]).toBe("open")
    expect(progressCalls).toBe(1)

    // 登录成功：存档接口从此返回已有记录
    progressResponse = jsonRes({ items: [savedRecord] })
    act(() => {
      pb.authStore.save(fakeJwt(), {
        id: "982plwg0mksh3cz",
        collectionId: "pbc_736967684",
        collectionName: "mes_users",
        username: "marin-dev",
        email: "galgame@muse.ai",
        verified: false,
        created: "2026-12-04 00:00:00.000Z",
        updated: "2026-12-04 00:00:00.000Z",
      } as never)
    })

    await waitFor(() => expect(latest.loadError).toBe(""), { timeout: 3000 })
    await waitFor(() => expect(latest.chapterState["1"]).toBe("cleared"), { timeout: 3000 })
    expect(progressCalls).toBe(2)
  })

  it("登录态变化但仍未登录时不重读，失败提示保留", async () => {
    installFetchMock()
    renderHome()

    await waitFor(() => expect(latest.loadError).toBe(FAIL_TEXT), { timeout: 3000 })
    act(() => {
      pb.authStore.clear()
    })
    await new Promise((r) => setTimeout(r, 100))
    expect(latest.loadError).toBe(FAIL_TEXT)
    expect(progressCalls).toBe(1)
  })
})
