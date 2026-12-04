// @vitest-environment jsdom
// 进度按账号隔离的前端契约测试（2026-12-04）：
// 隔离由服务端简写 API 强制执行（列表按登录账号过滤、写操作校验归属、POST 幂等）；
// 前端只负责两件事 —— 用服务端返回的（已隔离的）第一条记录当作自己的存档，
// 以及创建默认进度时不在 body 里带 user（归属由服务端按登录账号写入）。
// 本文件不测服务端逻辑本身（那部分在真机上用临时账号验），只测前端契约。
import { afterEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, render, waitFor } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { useLevel } from "../useLevel"
import { LevelPage } from "../LevelPage"
import type { ProgressRecord } from "@/content/chapters"
import { buildDefaultProgress } from "@/content/chapters"
import ch1Json from "../../../../public/content/levels/ch1.json"
import ch2Json from "../../../../public/content/levels/ch2.json"
import ch3Json from "../../../../public/content/levels/ch3.json"
import ch4Json from "../../../../public/content/levels/ch4.json"
import ch5Json from "../../../../public/content/levels/ch5.json"
import levelIndexJson from "../../../../public/content/levels/index.json"
import termsJson from "../../../../public/content/terms.json"
import type { ReactNode } from "react"

const ch1: unknown = ch1Json
const ch2: unknown = ch2Json
const ch3: unknown = ch3Json
const ch4: unknown = ch4Json
const ch5: unknown = ch5Json
const termsData: unknown = termsJson

function jsonRes(data: unknown): Response {
  const res = { ok: true, status: 200, json: async () => data }
  return res as unknown as Response
}

type Call = { url: string; method: string; body?: string }
let calls: Call[] = []
/** 当前测试要模拟的服务端列表返回（已按登录账号隔离过的） */
let listItems: unknown[] = []
let postResult: unknown = { id: "rec-new" }

let latest: ReturnType<typeof useLevel>

function Harness() {
  const p = useLevel()
  latest = p
  return <LevelPage {...p} />
}

function renderLevel(chapter = 1) {
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[`/level?ch=${chapter}`]}>{children}</MemoryRouter>
  )
  return render(<Harness />, { wrapper: Wrapper })
}

function installFetchMock() {
  calls = []
  const fetchMock = vi.fn(async (input: unknown, init?: RequestInit) => {
    const url = String(input)
    const method = init?.method ?? "GET"
    if (url.includes("/api/player_progress")) {
      calls.push({ url, method, body: typeof init?.body === "string" ? init.body : undefined })
      if (method === "PATCH") return jsonRes({ ok: true })
      if (method === "POST") return jsonRes(postResult)
      return jsonRes({ items: listItems })
    }
    if (url.includes("terms.json")) return jsonRes(termsData)
    if (url.includes("levels/index.json")) return jsonRes(levelIndexJson)
    if (url.includes("levels/ch4.json")) return jsonRes(ch4)
    if (url.includes("levels/ch5.json")) return jsonRes(ch5)
    if (url.includes("levels/ch3.json")) return jsonRes(ch3)
    if (url.includes("levels/ch2.json")) return jsonRes(ch2)
    if (url.includes("levels/ch1.json")) return jsonRes(ch1)
    throw new Error(`测试里出现意料之外的请求: ${url}`)
  })
  vi.stubGlobal("fetch", fetchMock)
}

async function bootstrap(chapter = 1) {
  renderLevel(chapter)
  await waitFor(() => expect(latest.loading).toBe(false), { timeout: 3000 })
  expect(latest.loadError).toBe("")
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe("进度按账号隔离（前端契约）", () => {
  it("列表返回带 user 的单条记录：直接当作自己的存档用，结算 PATCH 回同一条记录", async () => {
    const saved: ProgressRecord & { id: string } = {
      ...buildDefaultProgress(),
      id: "rec-monika",
      user: "u-monika",
      chapter_status: { "1": "cleared", "2": "open", "3": "locked", "4": "locked", "5": "locked" },
    }
    listItems = [saved]
    postResult = { id: "rec-new" }
    installFetchMock()

    await bootstrap()
    // 采用服务端已隔离的记录：章节状态与该记录一致
    expect(latest.chapterState).toEqual(saved.chapter_status)
    // 列表非空，不应再 POST 创建默认进度
    expect(calls.filter((c) => c.method === "POST").length).toBe(0)

    // 直接结算：写回同一条记录（服务端会再校验归属，他人记录会 403）
    await act(async () => {
      await latest.finishLevel()
    })
    expect(latest.phase).toBe("result")
    const patched = calls.filter((c) => c.method === "PATCH")
    expect(patched.length).toBe(1)
    expect(patched[0].url).toContain("/api/player_progress/rec-monika")
  })

  it("新账号首次进入：列表为空时 POST 默认进度，且 body 里不带 user（归属由服务端写入）", async () => {
    listItems = []
    postResult = { id: "rec-new", user: "u-new" }
    installFetchMock()

    await bootstrap()
    // 默认进度：第一章开放
    expect(latest.chapterState["1"]).toBe("open")

    await waitFor(() => expect(calls.filter((c) => c.method === "POST").length).toBe(1))
    const post = calls.find((c) => c.method === "POST")!
    const body = JSON.parse(post.body ?? "{}") as Record<string, unknown>
    // 关键契约：前端不声明归属；服务端按登录账号强制写入 user
    expect(body).not.toHaveProperty("user")
    expect(body.chapter_status).toEqual(buildDefaultProgress().chapter_status)
  })
})
