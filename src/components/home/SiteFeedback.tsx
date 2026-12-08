import { FormEvent, useCallback, useEffect, useState } from "react"
import { MessageSquareText } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getPocketBaseUrl, pbFetch } from "@/lib/pb"
import { useMesAuth } from "@/components/MesAuthGate"

type FeedbackState = "idle" | "sending" | "sent" | "error" | "need-login"
type ListState = "loading" | "ready" | "error"

type GuestbookItem = {
  id: string
  message: string
  page_path: string
  created: string | null
  author_name?: string
}

function formatCreated(value: string | null): string {
  if (!value) return ""
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return date.toLocaleString("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })
}

/**
 * Public guestbook: anyone can read the message list; posting requires login.
 * Notes live in the private PocketBase collection `site_feedback` and are
 * served by the public GET /api/site_feedback route (newest first);
 * POST /api/site_feedback requires a mes_users login and records the author
 * server-side; see templates/pb_hooks/site_feedback.pb.js for the backend.
 * The list failing to load never blocks submitting a note.
 */
export function SiteFeedback() {
  const { valid: loggedIn, setOpen: openLogin } = useMesAuth()
  const [message, setMessage] = useState("")
  const [website, setWebsite] = useState("")
  const [state, setState] = useState<FeedbackState>("idle")
  const [items, setItems] = useState<GuestbookItem[]>([])
  const [listState, setListState] = useState<ListState>("loading")

  const loadList = useCallback(async () => {
    try {
      const response = await pbFetch(`${getPocketBaseUrl()}/api/site_feedback?perPage=50`)
      if (!response.ok) throw new Error("guestbook_load_failed")
      const data = (await response.json()) as { items?: GuestbookItem[] }
      setItems(Array.isArray(data.items) ? data.items : [])
      setListState("ready")
    } catch {
      setListState("error")
    }
  }, [])

  useEffect(() => {
    void loadList()
  }, [loadList])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!loggedIn) {
      setState("need-login")
      return
    }
    const trimmed = message.trim()
    if (!trimmed || trimmed.length > 1200) return
    setState("sending")
    try {
      const response = await pbFetch(`${getPocketBaseUrl()}/api/site_feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed, page_path: window.location.pathname, website }),
      })
      if (response.status === 401) {
        setState("need-login")
        return
      }
      if (!response.ok) throw new Error("feedback_submit_failed")
      setMessage("")
      setWebsite("")
      setState("sent")
      void loadList()
    } catch {
      setState("error")
    }
  }

  return (
    <section aria-labelledby="site-feedback-title" className="mx-auto mt-8 max-w-2xl rounded-2xl border border-border bg-card/90 p-5 text-left shadow-sm sm:p-6">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <MessageSquareText className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <h2 id="site-feedback-title" className="font-semibold text-foreground">给网站提个建议</h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">哪里难懂、哪里好用，或想增加什么内容，都可以留言。</p>
        </div>
      </div>
      {!loggedIn ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-background/70 px-4 py-3">
          <p className="text-sm text-muted-foreground">登录后才能留言。</p>
          <Button type="button" className="rounded-full" onClick={() => openLogin(true)}>
            去登录
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-4 space-y-3">
          <label className="sr-only" htmlFor="site-feedback-message">反馈内容</label>
          <textarea
            id="site-feedback-message"
            required
            maxLength={1200}
            rows={4}
            value={message}
            onChange={(event) => {
              setMessage(event.target.value)
              if (state !== "sending") setState("idle")
            }}
            placeholder="写下你的想法……"
            className="w-full resize-y rounded-xl border border-input bg-background px-3 py-2.5 text-sm leading-6 outline-none transition placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
          />
          <label className="pointer-events-none absolute -left-[10000px] h-px w-px overflow-hidden" aria-hidden="true">
            Website
            <input tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="min-h-5 text-sm" role="status" aria-live="polite">
              {state === "sent" && <span className="text-primary">谢谢你，反馈已收到！</span>}
              {state === "error" && <span className="text-destructive">暂时没提交成功，请稍后再试。</span>}
              {state === "need-login" && <span className="text-destructive">请先登录再留言。</span>}
            </p>
            <Button type="submit" disabled={state === "sending" || !message.trim()} className="rounded-full">
              {state === "sending" ? "提交中…" : "提交反馈"}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">请勿填写密码、联系方式或其他敏感信息。</p>
        </form>
      )}
      <div className="mt-6 border-t border-border/70 pt-5">
        <h3 className="font-semibold text-foreground">大家的留言</h3>
        {listState === "loading" && <p className="mt-2 text-sm text-muted-foreground">留言加载中…</p>}
        {listState === "error" && <p className="mt-2 text-sm text-muted-foreground">留言暂时加载不出来，但仍可在上方提交。</p>}
        {listState === "ready" && items.length === 0 && (
          <p className="mt-2 text-sm text-muted-foreground">还没有留言，来写第一条吧。</p>
        )}
        {listState === "ready" && items.length > 0 && (
          <ul className="mt-3 space-y-3">
            {items.map((item) => {
              const created = formatCreated(item.created)
              return (
                <li key={item.id} className="rounded-xl border border-border/70 bg-background/70 px-3.5 py-3">
                  <p className="whitespace-pre-wrap text-sm leading-6 text-foreground">{item.message}</p>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {item.author_name ? `${item.author_name}` : ""}
                    {item.author_name && created ? " · " : ""}
                    {created}
                    {created && item.page_path ? " · " : ""}
                    {item.page_path ? `来自 ${item.page_path}` : ""}
                  </p>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}
