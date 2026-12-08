// 后台管理接口封装（/api/admin/* 与注册接口）。
// 权限以服务端为准：所有管理接口都要求 monika 或 marin-dev 的登录态，
// 前端这里的 ADMIN_IDS 只做界面展示（路由守卫、按钮显隐），不作为安全依据。
import { getPocketBaseUrl, pbFetch } from "@/lib/pb"

export const MONIKA_ID = "5aipu96dx5kooxu"
export const MARIN_DEV_ID = "982plwg0mksh3cz"
export const ADMIN_IDS: readonly string[] = [MONIKA_ID, MARIN_DEV_ID]

/** 管理后台的日期显示：空值或非法日期显示为 —（mes_users 表没有 created 列）。 */
export function formatAdminDate(value: string | null | undefined): string {
  if (!value) return "—"
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("zh-CN")
}

export function isAdminId(id: string | null | undefined): boolean {
  return !!id && ADMIN_IDS.includes(id)
}

/** 题目质量标准（松本 2026-12-08）：后台题目增改时须遵守并确认。 */
export const QUESTION_QUALITY_STANDARD =
  "题目不要只是 AI 能看懂选对，必须贴近现实、让从业者能看懂选对；每道题要讲清业务道理（为什么这么做），帮他理解并记忆业务、成为独当一面的实施/运维；不要出靠抠字眼、纯记忆定义就能蒙对的题。"

export interface RegisterInput {
  username: string
  email: string
  password: string
  confirmPassword: string
}

/** 注册表单纯前端校验；服务端 hook 会再校验一次（以服务端为准）。 */
export function validateRegisterInput(input: RegisterInput): string | null {
  const username = input.username.trim()
  const email = input.email.trim()
  if (!/^[A-Za-z0-9_]{3,30}$/.test(username)) return "用户名为 3–30 位字母、数字或下划线。"
  if (email.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "邮箱格式不正确。"
  if (input.password.length < 8 || input.password.length > 64) return "密码至少 8 位，最多 64 位。"
  if (input.password !== input.confirmPassword) return "两次输入的密码不一致。"
  return null
}

/** 注册申请（公开接口，不需要登录）。成功后等待管理员审核，不自动登录。 */
export async function registerAccount(input: RegisterInput): Promise<{ ok: boolean; message: string }> {
  const res = await pbFetch(`${getPocketBaseUrl()}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: input.username.trim(), email: input.email.trim(), password: input.password }),
  })
  const data = (await res.json().catch(() => null)) as { ok?: boolean; message?: string; error?: string } | null
  if (!res.ok || !data?.ok) throw new Error(data?.message || `提交失败（HTTP ${res.status}）`)
  return { ok: true, message: data.message || "申请已提交，等待管理员审核。" }
}

async function adminGet<T>(path: string): Promise<T> {
  const res = await pbFetch(`${getPocketBaseUrl()}${path}`)
  const data = (await res.json().catch(() => null)) as T & { error?: string; message?: string } | null
  if (!res.ok || !data) throw new Error(data?.message || data?.error || `请求失败（HTTP ${res.status}）`)
  return data as T
}

async function adminPost<T>(path: string, body: unknown): Promise<T> {
  const res = await pbFetch(`${getPocketBaseUrl()}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
  })
  const data = (await res.json().catch(() => null)) as T & { error?: string; message?: string } | null
  if (!res.ok || !data) throw new Error(data?.message || data?.error || `请求失败（HTTP ${res.status}）`)
  return data as T
}

export interface AdminOverview {
  accounts: number
  pendingRegistrations: number
  progressRecords: number
  feedback: number
  logs: number
}

export interface AdminAccount {
  id: string
  username: string
  email: string
  verified: boolean
  created: string
}

export interface FeedbackAdminItem {
  id: string
  message: string
  page_path: string
  author_name: string
  handled: boolean
  created: string
}

export interface ProgressAdminItem {
  id: string
  user: string
  username: string
  chapter_status: Record<string, string> | null
  gauges: Record<string, number> | null
  updated: string
}

export interface AdminLogItem {
  id: string
  actor: string
  actor_name: string
  action: string
  target: string
  detail: string
  created: string
}

export const getAdminOverview = () => adminGet<AdminOverview>("/api/admin/overview")
export const listAdminAccounts = () =>
  adminGet<{ items: AdminAccount[]; devPassword: string | null }>("/api/admin/accounts")
export const approveAccount = (id: string) => adminPost<{ ok: boolean }>(`/api/admin/accounts/${id}/approve`, {})
export const rejectAccount = (id: string) => adminPost<{ ok: boolean }>(`/api/admin/accounts/${id}/reject`, {})
export const changeAccountPassword = (id: string, body: { oldPassword?: string; newPassword: string }) =>
  adminPost<{ ok: boolean }>(`/api/admin/accounts/${id}/password`, body)
export const listAdminFeedback = (page = 1) =>
  adminGet<{ items: FeedbackAdminItem[]; totalItems: number }>(`/api/admin/feedback?page=${page}&perPage=50`)
export const handleFeedback = (id: string) => adminPost<{ ok: boolean }>(`/api/admin/feedback/${id}/handle`, {})
export const listAdminProgress = () => adminGet<{ items: ProgressAdminItem[] }>("/api/admin/progress")
export const listAdminLogs = (actor = "", action = "", page = 1) => {
  const q = new URLSearchParams({ page: String(page), perPage: "50" })
  if (actor) q.set("actor", actor)
  if (action) q.set("action", action)
  return adminGet<{ items: AdminLogItem[]; totalItems: number }>(`/api/admin/logs?${q.toString()}`)
}

export interface AdminQuestionItem {
  id: string
  text?: string
  prompt?: string
  answer?: string
  options?: Array<{ id: string; text: string }>
  term_ids?: string[]
  feedback?: { factory: string; data: string; consultant: string }
  note?: string
  [key: string]: unknown
}

export interface SaveQuestionInput {
  chapter: number
  stageId: string
  itemId: string
  mode: "update" | "add" | "delete"
  item?: AdminQuestionItem
  qualityConfirmed?: boolean
}

export const saveQuestion = (input: SaveQuestionInput) =>
  adminPost<{ ok: boolean; file: string; stageId: string; itemId: string; mode: string }>("/api/admin/questions", input)
