import { createContext, FormEvent, useContext, useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { LogIn, UserRound } from "lucide-react"
import { pb } from "@/lib/pb"
import { isAdminId, registerAccount, validateRegisterInput } from "@/lib/adminApi"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

type AuthState = { valid: boolean; revision: number }
type MesAuthContextValue = { valid: boolean; setOpen: (open: boolean) => void }
const MesAuthContext = createContext<MesAuthContextValue | null>(null)

/** 供留言板等组件打开登录弹窗：返回当前登录态与打开弹窗的方法。 */
export function useMesAuth(): MesAuthContextValue {
  const context = useContext(MesAuthContext)
  if (!context) return { valid: false, setOpen: () => {} }
  return context
}

function hasMesAuth(): boolean {
  return pb.authStore.isValid && pb.authStore.model?.collectionName === "mes_users"
}

export function MesAuthGate({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<AuthState>(() => ({ valid: hasMesAuth(), revision: 0 }))
  const [mode, setMode] = useState<"login" | "register">("login")
  const [identity, setIdentity] = useState("")
  const [password, setPassword] = useState("")
  const [regUsername, setRegUsername] = useState("")
  const [regEmail, setRegEmail] = useState("")
  const [regPassword, setRegPassword] = useState("")
  const [regConfirm, setRegConfirm] = useState("")
  const [regDone, setRegDone] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  useEffect(() => pb.authStore.onChange(() => {
    setAuth((current) => ({ valid: hasMesAuth(), revision: current.revision + 1 }))
  }, true), [])

  async function submitLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setBusy(true)
    try {
      await pb.collection("mes_users").authWithPassword(identity.trim(), password)
      setPassword("")
      setOpen(false)
    } catch {
      setError("账号或密码不正确，或账号正在等待审核。")
    } finally {
      setBusy(false)
    }
  }

  async function submitRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setRegDone("")
    const invalid = validateRegisterInput({
      username: regUsername,
      email: regEmail,
      password: regPassword,
      confirmPassword: regConfirm,
    })
    if (invalid) {
      setError(invalid)
      return
    }
    setBusy(true)
    try {
      const result = await registerAccount({
        username: regUsername,
        email: regEmail,
        password: regPassword,
        confirmPassword: regConfirm,
      })
      setRegDone(result.message)
      setRegPassword("")
      setRegConfirm("")
    } catch (err) {
      setError(err instanceof Error ? err.message : "提交失败，请稍后再试。")
    } finally {
      setBusy(false)
    }
  }

  const model = pb.authStore.model
  const isAdmin = auth.valid && isAdminId(model?.id)

  return (
    <MesAuthContext.Provider value={{ valid: auth.valid, setOpen }}>
      {children}
      <Dialog open={open} onOpenChange={(next) => {
        setOpen(next)
        if (!next) {
          setMode("login")
          setError("")
          setRegDone("")
        }
      }}>
        <DialogContent
          overlayClassName="bg-black/40 backdrop-blur-[2px]"
          className="max-w-[calc(100vw-2rem)] rounded-2xl border-border/70 bg-card/95 p-6 shadow-2xl backdrop-blur sm:max-w-sm"
        >
          <DialogHeader className="space-y-2 pr-6 text-left">
            <DialogTitle className="text-xl">
              {auth.valid ? "账户" : mode === "register" ? "注册申请" : "登录"}
            </DialogTitle>
            <DialogDescription>
              {auth.valid
                ? "登录后可使用受保护的实操和个人存档。"
                : mode === "register"
                  ? "提交注册申请，管理员审核通过后即可登录。注册时只收集用户名、邮箱与密码。"
                  : "学习内容公开可读；数据库 / SSH 实操与个人存档需要应用账号。没有账号？可以提交注册申请。"}
            </DialogDescription>
          </DialogHeader>
          {auth.valid ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4 rounded-xl border bg-background/70 p-4">
                <span className="text-sm text-muted-foreground">
                  当前已登录{model?.username ? `：${String(model.username)}` : ""}
                </span>
                <Button type="button" variant="outline" onClick={() => {
                  pb.authStore.clear()
                  setOpen(false)
                }}>
                  退出登录
                </Button>
              </div>
              {isAdmin && (
                <Button
                  type="button"
                  className="h-11 w-full rounded-xl"
                  onClick={() => {
                    setOpen(false)
                    navigate("/admin")
                  }}
                >
                  进入后台管理
                </Button>
              )}
            </div>
          ) : mode === "register" ? (
            <form onSubmit={submitRegister} className="space-y-4">
              <label className="block space-y-1.5 text-sm font-medium">
                <span>用户名</span>
                <input
                  autoComplete="username"
                  autoFocus
                  type="text"
                  required
                  value={regUsername}
                  onChange={(event) => setRegUsername(event.target.value)}
                  placeholder="3–30 位字母、数字或下划线"
                  className="h-11 w-full rounded-xl border border-input bg-background px-3 text-base shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>
              <label className="block space-y-1.5 text-sm font-medium">
                <span>邮箱</span>
                <input
                  autoComplete="email"
                  type="email"
                  required
                  value={regEmail}
                  onChange={(event) => setRegEmail(event.target.value)}
                  className="h-11 w-full rounded-xl border border-input bg-background px-3 text-base shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>
              <label className="block space-y-1.5 text-sm font-medium">
                <span>密码</span>
                <input
                  autoComplete="new-password"
                  type="password"
                  required
                  value={regPassword}
                  onChange={(event) => setRegPassword(event.target.value)}
                  placeholder="至少 8 位"
                  className="h-11 w-full rounded-xl border border-input bg-background px-3 text-base shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>
              <label className="block space-y-1.5 text-sm font-medium">
                <span>确认密码</span>
                <input
                  autoComplete="new-password"
                  type="password"
                  required
                  value={regConfirm}
                  onChange={(event) => setRegConfirm(event.target.value)}
                  className="h-11 w-full rounded-xl border border-input bg-background px-3 text-base shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              {regDone && <p role="status" className="text-sm text-primary">{regDone}</p>}
              <Button disabled={busy} type="submit" className="h-11 w-full rounded-xl">
                {busy ? "提交中…" : "提交注册申请"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="h-9 w-full rounded-xl"
                onClick={() => {
                  setMode("login")
                  setError("")
                  setRegDone("")
                }}
              >
                已有账号？去登录
              </Button>
            </form>
          ) : (
            <form onSubmit={submitLogin} className="space-y-4">
              <label className="block space-y-1.5 text-sm font-medium">
                <span>账号</span>
                <input
                  autoComplete="username"
                  autoFocus
                  type="text"
                  required
                  value={identity}
                  onChange={(event) => setIdentity(event.target.value)}
                  className="h-11 w-full rounded-xl border border-input bg-background px-3 text-base shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>
              <label className="block space-y-1.5 text-sm font-medium">
                <span>密码</span>
                <input
                  autoComplete="current-password"
                  type="password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="h-11 w-full rounded-xl border border-input bg-background px-3 text-base shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button disabled={busy} type="submit" className="h-11 w-full rounded-xl">
                {busy ? "正在登录…" : "登录"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="h-9 w-full rounded-xl"
                onClick={() => {
                  setMode("register")
                  setError("")
                }}
              >
                没有账号？提交注册申请
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </MesAuthContext.Provider>
  )
}

/** Compact account action for the site navigation; the dialog itself remains owned by the gate. */
export function MesAuthTrigger() {
  const context = useContext(MesAuthContext)
  if (!context) return null
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      aria-label={context.valid ? "打开账户面板" : "打开登录面板"}
      onClick={() => context.setOpen(true)}
      className="min-h-[44px] shrink-0 border-primary/40 bg-primary/5 text-primary hover:bg-primary/10 focus-visible:shadow-[var(--focus-ring)]"
    >
      {context.valid ? <UserRound aria-hidden="true" className="h-4 w-4 sm:mr-2" /> : <LogIn aria-hidden="true" className="h-4 w-4 sm:mr-2" />}
      <span className="hidden sm:inline">{context.valid ? "账户" : "登录"}</span>
    </Button>
  )
}
