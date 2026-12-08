// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"

const mocks = vi.hoisted(() => ({
  authStore: {
    isValid: false as boolean,
    model: null as { collectionName?: string; id?: string; username?: string } | null,
    onChange: vi.fn(() => () => {}),
    clear: vi.fn(),
  },
  authWithPassword: vi.fn(),
  registerAccount: vi.fn(),
}))

vi.mock("@/lib/pb", () => ({
  pb: {
    authStore: mocks.authStore,
    collection: () => ({ authWithPassword: mocks.authWithPassword }),
  },
}))

vi.mock("@/lib/adminApi", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/adminApi")>()
  return { ...original, registerAccount: mocks.registerAccount }
})

import { MesAuthGate, MesAuthTrigger } from "../MesAuthGate"

afterEach(() => cleanup())
beforeEach(() => {
  mocks.authStore.isValid = false
  mocks.authStore.model = null
  mocks.authStore.onChange.mockClear()
  mocks.authStore.clear.mockClear()
  mocks.authWithPassword.mockReset()
  mocks.registerAccount.mockReset()
})

function renderGate() {
  return render(
    <MemoryRouter>
      <MesAuthGate><nav><MesAuthTrigger /></nav><main>学习内容</main></MesAuthGate>
    </MemoryRouter>,
  )
}

function openDialog() {
  fireEvent.click(screen.getByRole("button", { name: "打开登录面板" }))
  expect(screen.getByRole("dialog")).toBeTruthy()
}

describe("MesAuthGate", () => {
  it("keeps the page unobstructed until the navigation login entry is opened", () => {
    renderGate()
    expect(screen.getByText("学习内容")).toBeTruthy()
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(screen.queryByLabelText("账号")).toBeNull()
    const trigger = screen.getByRole("button", { name: "打开登录面板" })
    expect(trigger.className).toContain("border-primary/40")
    expect(trigger.className).not.toContain("fixed")
    fireEvent.click(trigger)
    expect(screen.getByRole("dialog")).toBeTruthy()
    expect(screen.getByLabelText("账号")).toBeTruthy()
  })

  it("authenticates by username and closes the dialog on success", async () => {
    mocks.authWithPassword.mockResolvedValueOnce({})
    renderGate()
    openDialog()
    fireEvent.change(screen.getByLabelText("账号"), { target: { value: " monika " } })
    fireEvent.change(screen.getByLabelText("密码"), { target: { value: "example-password" } })
    fireEvent.click(screen.getByRole("button", { name: "登录" }))
    await waitFor(() => expect(mocks.authWithPassword).toHaveBeenCalledWith("monika", "example-password"))
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  })

  it("shows the register form and rejects an invalid registration client-side", async () => {
    renderGate()
    openDialog()
    fireEvent.click(screen.getByRole("button", { name: "没有账号？提交注册申请" }))
    expect(screen.getByLabelText("用户名")).toBeTruthy()
    expect(screen.getByLabelText("邮箱")).toBeTruthy()
    expect(screen.getByLabelText("确认密码")).toBeTruthy()
    fireEvent.change(screen.getByLabelText("用户名"), { target: { value: "new_user" } })
    fireEvent.change(screen.getByLabelText("邮箱"), { target: { value: "new@example.com" } })
    fireEvent.change(screen.getByLabelText("密码"), { target: { value: "short" } })
    fireEvent.change(screen.getByLabelText("确认密码"), { target: { value: "short" } })
    fireEvent.click(screen.getByRole("button", { name: "提交注册申请" }))
    await waitFor(() => expect(screen.getByRole("alert").textContent).toMatch(/密码/))
    expect(mocks.registerAccount).not.toHaveBeenCalled()
  })

  it("submits a valid registration and shows the pending-review message", async () => {
    mocks.registerAccount.mockResolvedValueOnce({ ok: true, message: "申请已提交，等待管理员审核。" })
    renderGate()
    openDialog()
    fireEvent.click(screen.getByRole("button", { name: "没有账号？提交注册申请" }))
    fireEvent.change(screen.getByLabelText("用户名"), { target: { value: "new_user" } })
    fireEvent.change(screen.getByLabelText("邮箱"), { target: { value: "new@example.com" } })
    fireEvent.change(screen.getByLabelText("密码"), { target: { value: "password123" } })
    fireEvent.change(screen.getByLabelText("确认密码"), { target: { value: "password123" } })
    fireEvent.click(screen.getByRole("button", { name: "提交注册申请" }))
    await waitFor(() => expect(mocks.registerAccount).toHaveBeenCalledWith({
      username: "new_user",
      email: "new@example.com",
      password: "password123",
      confirmPassword: "password123",
    }))
    await waitFor(() => expect(screen.getByRole("status").textContent).toMatch(/等待管理员审核/))
  })

  it("shows the admin entry button for an admin account", () => {
    mocks.authStore.isValid = true
    mocks.authStore.model = { collectionName: "mes_users", id: "5aipu96dx5kooxu", username: "monika" }
    renderGate()
    fireEvent.click(screen.getByRole("button", { name: "打开账户面板" }))
    expect(screen.getByRole("dialog")).toBeTruthy()
    expect(screen.getByText(/当前已登录：monika/)).toBeTruthy()
    expect(screen.getByRole("button", { name: "进入后台管理" })).toBeTruthy()
  })
})
