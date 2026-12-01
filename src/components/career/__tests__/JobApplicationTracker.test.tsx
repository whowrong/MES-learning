// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { JOB_APPLICATIONS_STORAGE_KEY, JobApplicationTracker } from "../JobApplicationTracker"

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  cleanup()
})

describe("JobApplicationTracker", () => {
  it("空公司名不记录，并提示", () => {
    render(<JobApplicationTracker />)
    fireEvent.click(screen.getByRole("button", { name: "记下来" }))
    expect(screen.getByText("先写公司名，再记下来。")).toBeTruthy()
    expect(window.localStorage.getItem(JOB_APPLICATIONS_STORAGE_KEY)).toBe("[]")
  })

  it("添加一条投递记录并持久化到 localStorage", () => {
    render(<JobApplicationTracker />)
    fireEvent.change(screen.getByLabelText("公司"), { target: { value: "艾普工华" } })
    fireEvent.click(screen.getByRole("button", { name: "记下来" }))
    expect(screen.getByText("艾普工华")).toBeTruthy()
    expect(screen.getByText("共 1 家，进行中 1 家")).toBeTruthy()
    const stored = JSON.parse(window.localStorage.getItem(JOB_APPLICATIONS_STORAGE_KEY) ?? "[]")
    expect(stored).toHaveLength(1)
    expect(stored[0].company).toBe("艾普工华")
    expect(stored[0].status).toBe("applied")
  })

  it("改状态后进行中计数变化，删除后列表为空", () => {
    render(<JobApplicationTracker />)
    fireEvent.change(screen.getByLabelText("公司"), { target: { value: "金思维" } })
    fireEvent.click(screen.getByRole("button", { name: "记下来" }))
    const select = screen.getByLabelText("金思维 的状态") as HTMLSelectElement
    fireEvent.change(select, { target: { value: "offer" } })
    expect(screen.getByText("共 1 家，进行中 0 家")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "删除 金思维" }))
    expect(screen.getByText("还没有记录")).toBeTruthy()
    expect(window.localStorage.getItem(JOB_APPLICATIONS_STORAGE_KEY)).toBe("[]")
  })

  it("刷新后从 localStorage 恢复已有记录", () => {
    window.localStorage.setItem(
      JOB_APPLICATIONS_STORAGE_KEY,
      JSON.stringify([
        { id: "x1", company: "博思软件", role: "软件实施工程师", status: "interview", appliedAt: "2026-12-01", note: "" },
      ]),
    )
    render(<JobApplicationTracker />)
    expect(screen.getByText("博思软件")).toBeTruthy()
    expect(screen.getByText("共 1 家，进行中 1 家")).toBeTruthy()
  })
})
