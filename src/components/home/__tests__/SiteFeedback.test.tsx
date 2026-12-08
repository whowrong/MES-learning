// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"

const mocks = vi.hoisted(() => ({
  pbFetch: vi.fn(),
  getPocketBaseUrl: vi.fn(() => "/__pb"),
}))

const authMocks = vi.hoisted(() => ({
  valid: true,
  setOpen: vi.fn(),
}))

vi.mock("@/lib/pb", () => mocks)
vi.mock("@/components/MesAuthGate", () => ({ useMesAuth: () => authMocks }))

import { SiteFeedback } from "../SiteFeedback"

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  authMocks.valid = true
  authMocks.setOpen.mockClear()
})

type GuestbookItem = { id: string; message: string; page_path: string; created: string | null }

function mockGuestbook(items: GuestbookItem[] = [], postOk = true) {
  mocks.pbFetch.mockImplementation(async (_url: string, init?: { method?: string }) => {
    if (init?.method === "POST") return { ok: postOk }
    return { ok: true, json: async () => ({ page: 1, perPage: 50, totalItems: items.length, items }) }
  })
}

describe("SiteFeedback", () => {
  it("loads and shows the guestbook list", async () => {
    mockGuestbook([{ id: "1", message: "希望增加更多工单案例", page_path: "/career-prep", created: "2026-12-01 06:55:54.946Z" }])
    render(<SiteFeedback />)
    expect(await screen.findByText("希望增加更多工单案例")).toBeTruthy()
    expect(screen.getByText(/来自 \/career-prep/)).toBeTruthy()
  })

  it("submits a note, shows the confirmation and refreshes the list", async () => {
    mockGuestbook([])
    render(<SiteFeedback />)
    expect(await screen.findByText("还没有留言，来写第一条吧。")).toBeTruthy()
    fireEvent.change(screen.getByLabelText("反馈内容"), { target: { value: "希望增加更多工单案例" } })
    fireEvent.click(screen.getByRole("button", { name: "提交反馈" }))
    await waitFor(() =>
      expect(mocks.pbFetch).toHaveBeenCalledWith("/__pb/api/site_feedback", expect.objectContaining({ method: "POST" })),
    )
    const postCall = mocks.pbFetch.mock.calls.find((call) => call[1]?.method === "POST")
    expect(JSON.parse(postCall![1].body)).toMatchObject({ message: "希望增加更多工单案例" })
    expect(await screen.findByText("谢谢你，反馈已收到！")).toBeTruthy()
  })

  it("shows a recoverable error if submission fails", async () => {
    mockGuestbook([], false)
    render(<SiteFeedback />)
    fireEvent.change(screen.getByLabelText("反馈内容"), { target: { value: "测试反馈" } })
    fireEvent.click(screen.getByRole("button", { name: "提交反馈" }))
    expect(await screen.findByText("暂时没提交成功，请稍后再试。")).toBeTruthy()
  })

  it("hides the form when logged out and offers to open the login dialog", async () => {
    authMocks.valid = false
    mockGuestbook([])
    render(<SiteFeedback />)
    expect(await screen.findByText("登录后才能留言。")).toBeTruthy()
    expect(screen.queryByLabelText("反馈内容")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "去登录" }))
    expect(authMocks.setOpen).toHaveBeenCalledWith(true)
  })

  it("still accepts submissions when the list fails to load", async () => {
    mocks.pbFetch.mockImplementation(async (_url: string, init?: { method?: string }) => {
      if (init?.method === "POST") return { ok: true }
      return { ok: false }
    })
    render(<SiteFeedback />)
    expect(await screen.findByText("留言暂时加载不出来，但仍可在上方提交。")).toBeTruthy()
    fireEvent.change(screen.getByLabelText("反馈内容"), { target: { value: "测试反馈" } })
    fireEvent.click(screen.getByRole("button", { name: "提交反馈" }))
    expect(await screen.findByText("谢谢你，反馈已收到！")).toBeTruthy()
  })
})
