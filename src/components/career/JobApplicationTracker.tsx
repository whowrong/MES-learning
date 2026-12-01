import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

/** 投递追踪：简单的投递记录清单，只存浏览器本地（localStorage），不用登录。 */
export const JOB_APPLICATIONS_STORAGE_KEY = "mes_job_applications_v1"

export type JobApplicationStatus =
  | "applied"
  | "waiting"
  | "interview"
  | "offer"
  | "rejected"
  | "closed"

export interface JobApplication {
  id: string
  company: string
  role: string
  status: JobApplicationStatus
  appliedAt: string
  note: string
}

export const JOB_APPLICATION_STATUSES: Array<{ id: JobApplicationStatus; label: string }> = [
  { id: "applied", label: "已投递" },
  { id: "waiting", label: "等回复" },
  { id: "interview", label: "面试中" },
  { id: "offer", label: "已发 offer" },
  { id: "rejected", label: "已拒绝" },
  { id: "closed", label: "已结束" },
]

function loadApplications(): JobApplication[] {
  try {
    const raw = window.localStorage.getItem(JOB_APPLICATIONS_STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (x): x is JobApplication =>
        typeof x === "object" &&
        x !== null &&
        typeof (x as JobApplication).id === "string" &&
        typeof (x as JobApplication).company === "string",
    )
  } catch {
    return []
  }
}

function todayStamp(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function JobApplicationTracker() {
  const [items, setItems] = useState<JobApplication[]>(() => loadApplications())
  const [company, setCompany] = useState("")
  const [role, setRole] = useState("MES实施顾问/实施工程师")
  const [appliedAt, setAppliedAt] = useState(() => todayStamp())
  const [note, setNote] = useState("")
  const [error, setError] = useState("")

  useEffect(() => {
    try {
      window.localStorage.setItem(JOB_APPLICATIONS_STORAGE_KEY, JSON.stringify(items))
    } catch {
      // 本地存储写满或被禁用时，列表只保留在内存里，不阻塞使用
    }
  }, [items])

  function addApplication() {
    const name = company.trim()
    if (!name) {
      setError("先写公司名，再记下来。")
      return
    }
    setError("")
    const entry: JobApplication = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      company: name,
      role: role.trim() || "MES实施顾问/实施工程师",
      status: "applied",
      appliedAt: appliedAt || todayStamp(),
      note: note.trim(),
    }
    setItems((prev) => [entry, ...prev])
    setCompany("")
    setNote("")
  }

  function changeStatus(id: string, status: JobApplicationStatus) {
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, status } : x)))
  }

  function removeApplication(id: string) {
    setItems((prev) => prev.filter((x) => x.id !== id))
  }

  const activeCount = items.filter((x) => x.status === "applied" || x.status === "waiting" || x.status === "interview").length

  return (
    <div className="mx-auto mt-6 max-w-3xl px-4 sm:px-6">
      <div className="rounded-2xl border bg-card p-5 shadow-sm">
        <div className="flex items-baseline gap-2">
          <h2 className="text-base font-bold text-foreground">投递追踪</h2>
          <span className="text-xs text-muted-foreground">
            {items.length === 0 ? "还没有记录" : `共 ${items.length} 家，进行中 ${activeCount} 家`}
          </span>
        </div>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          每家都记下来：公司、岗位、投递日期、状态。只存在你自己的浏览器里（localStorage），不用登录、不会上传。
          超过 2 周没回复的，跟进一次，没动静就换目标——每周复盘一次这张清单。
        </p>

        <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className="grid gap-1 text-xs text-muted-foreground">
            公司 *
            <Input
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="例如：艾普工华 / 金思维"
              aria-label="公司"
            />
          </label>
          <label className="grid gap-1 text-xs text-muted-foreground">
            岗位
            <Input value={role} onChange={(e) => setRole(e.target.value)} placeholder="岗位名称" aria-label="岗位" />
          </label>
          <label className="grid gap-1 text-xs text-muted-foreground">
            投递日期
            <Input type="date" value={appliedAt} onChange={(e) => setAppliedAt(e.target.value)} aria-label="投递日期" />
          </label>
        </div>
        <div className="mt-2 flex gap-2">
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="备注（可选）：比如通过什么渠道投的、约了哪天面试"
            aria-label="备注"
          />
          <Button type="button" onClick={addApplication} className="shrink-0">
            记下来
          </Button>
        </div>
        {error && <p className="mt-2 text-xs text-destructive">{error}</p>}

        {items.length > 0 && (
          <ul className="mt-4 grid gap-2">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center gap-2 rounded-xl border bg-background px-3 py-2 text-sm"
              >
                <span className="font-medium text-foreground">{item.company}</span>
                <span className="text-xs text-muted-foreground">{item.role}</span>
                <span className="text-xs text-muted-foreground">{item.appliedAt}</span>
                {item.note && <span className="w-full text-xs text-muted-foreground">备注：{item.note}</span>}
                <span className="ml-auto flex items-center gap-2">
                  <label className="sr-only" htmlFor={`status-${item.id}`}>
                    状态
                  </label>
                  <select
                    id={`status-${item.id}`}
                    value={item.status}
                    onChange={(e) => changeStatus(item.id, e.target.value as JobApplicationStatus)}
                    className="rounded-lg border bg-background px-2 py-1 text-xs text-foreground"
                    aria-label={`${item.company} 的状态`}
                  >
                    {JOB_APPLICATION_STATUSES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                  <Button type="button" variant="ghost" size="sm" onClick={() => removeApplication(item.id)} aria-label={`删除 ${item.company}`}>
                    删除
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
