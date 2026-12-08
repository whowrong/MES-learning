import { useCallback, useEffect, useState } from "react"
import { loadLevel, loadTerms, type LevelDef, type TermDef } from "@/content/loader"
import {
  QUESTION_QUALITY_STANDARD,
  saveQuestion,
  type AdminQuestionItem,
} from "@/lib/adminApi"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

type StageKind = "match" | "quiz" | "fill" | "sort" | "judge"

interface Draft {
  stageId: string
  stageType: StageKind
  mode: "update" | "add"
  itemId: string
  item: AdminQuestionItem
}

function stageItems(stage: LevelDef["stages"][number]): AdminQuestionItem[] {
  if (stage.type === "match") return stage.quotes as AdminQuestionItem[]
  if (stage.type === "quiz" || stage.type === "fill") return stage.questions as AdminQuestionItem[]
  if (stage.type === "sort") return stage.steps as AdminQuestionItem[]
  return []
}

function itemStem(item: AdminQuestionItem): string {
  return String(item.text || item.prompt || "")
}

function emptyItem(stageType: StageKind, id: string): AdminQuestionItem {
  if (stageType === "match") {
    return { id, text: "", answer: "", term_ids: [], feedback: { factory: "", data: "", consultant: "" } }
  }
  if (stageType === "sort") {
    return { id, text: "", note: "" }
  }
  return {
    id,
    prompt: "",
    options: [
      { id: "o1", text: "" },
      { id: "o2", text: "" },
    ],
    answer: "o1",
    term_ids: [],
    feedback: { factory: "", data: "", consultant: "" },
  }
}

export function QuestionsTab() {
  const [chapter, setChapter] = useState(1)
  const [level, setLevel] = useState<LevelDef | null>(null)
  const [terms, setTerms] = useState<Record<string, TermDef>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [query, setQuery] = useState("")
  const [draft, setDraft] = useState<Draft | null>(null)
  const [qualityConfirmed, setQualityConfirmed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState("")
  const [saveError, setSaveError] = useState("")

  const load = useCallback(async (ch: number) => {
    setLoading(true)
    setError("")
    try {
      const [lv, tm] = await Promise.all([loadLevel(ch), loadTerms()])
      setLevel(lv)
      setTerms(tm)
    } catch (err) {
      setError(err instanceof Error ? err.message : "章节加载失败。")
      setLevel(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load(chapter)
  }, [chapter, load])

  function startEdit(stageId: string, stageType: StageKind, item: AdminQuestionItem) {
    setDraft({ stageId, stageType, mode: "update", itemId: item.id, item: JSON.parse(JSON.stringify(item)) as AdminQuestionItem })
    setQualityConfirmed(false)
    setSaveMsg("")
    setSaveError("")
  }

  function startAdd(stageId: string, stageType: StageKind, existing: AdminQuestionItem[]) {
    const prefix = stageType === "match" ? "q" : stageType === "sort" ? "s" : "z"
    let n = existing.length + 1
    let id = `${prefix}${n}`
    while (existing.some((it) => it.id === id)) {
      n += 1
      id = `${prefix}${n}`
    }
    setDraft({ stageId, stageType, mode: "add", itemId: id, item: emptyItem(stageType, id) })
    setQualityConfirmed(false)
    setSaveMsg("")
    setSaveError("")
  }

  async function saveDraft() {
    if (!draft || !level) return
    setSaving(true)
    setSaveMsg("")
    setSaveError("")
    try {
      await saveQuestion({
        chapter,
        stageId: draft.stageId,
        itemId: draft.itemId,
        mode: draft.mode,
        item: draft.item,
        qualityConfirmed,
      })
      setSaveMsg(draft.mode === "add" ? "已新增题目。" : "已保存修改。")
      setDraft(null)
      await load(chapter)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "保存失败。")
    } finally {
      setSaving(false)
    }
  }

  async function deleteDraft() {
    if (!draft || !level) return
    setSaving(true)
    setSaveMsg("")
    setSaveError("")
    try {
      await saveQuestion({ chapter, stageId: draft.stageId, itemId: draft.itemId, mode: "delete" })
      setSaveMsg("已删除题目。")
      setDraft(null)
      await load(chapter)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "删除失败。")
    } finally {
      setSaving(false)
    }
  }

  const q = query.trim()
  const draftStage = draft && level ? level.stages.find((s) => s.id === draft.stageId) : null

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>题目管理</CardTitle>
          <CardDescription>
            按章节检索题目；新增、修改题干 / 选项 / 答案 / 解析 / 关联术语。保存时服务端校验
            docs/content-format.md 红线（单题单解、题干不漏答案、三句话讲解、术语存在），并同时写入
            仓库源文件与线上文件，每次修改记审计日志。
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm leading-6">
            <p className="font-semibold text-foreground">出题标准（松本要求）</p>
            <p className="mt-1 text-muted-foreground">{QUESTION_QUALITY_STANDARD}</p>
            <p className="mt-1 text-muted-foreground">
              保存每道题时都要勾选确认符合该标准；服务端也会检查题干与讲解的篇幅（题干要写真实业务场景、
              consultant 要讲清业务道理），不符合会被退回。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {[1, 2, 3, 4, 5].map((ch) => (
              <Button
                key={ch}
                type="button"
                variant={chapter === ch ? "default" : "outline"}
                size="sm"
                className="rounded-full"
                onClick={() => {
                  setChapter(ch)
                  setDraft(null)
                }}
              >
                第 {ch} 章
              </Button>
            ))}
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="按题干关键字检索…"
              className="h-9 min-w-52 flex-1 rounded-full"
            />
          </div>
          {saveMsg && <p role="status" className="text-sm text-primary">{saveMsg}</p>}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {loading && <p className="text-sm text-muted-foreground">章节加载中…</p>}
          {!loading && level && level.stages.map((stage) => {
            const items = stageItems(stage)
            const filtered = q ? items.filter((it) => itemStem(it).includes(q)) : items
            return (
              <div key={stage.id} className="rounded-xl border border-border/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-foreground">
                    {stage.title}
                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                      {stage.type} · {items.length} 题
                    </span>
                  </p>
                  {stage.type !== "judge" && (
                    <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={() => startAdd(stage.id, stage.type as StageKind, items)}>
                      新增题目
                    </Button>
                  )}
                </div>
                {stage.type === "judge" ? (
                  <p className="mt-2 text-sm text-muted-foreground">
                    judge 关由 match 题库自动衍生，不可直接编辑；请改对应的 match 题。
                  </p>
                ) : filtered.length === 0 ? (
                  <p className="mt-2 text-sm text-muted-foreground">没有匹配的题目。</p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {filtered.map((item) => (
                      <li key={item.id} className="flex items-start justify-between gap-3 rounded-lg border border-border/50 bg-background/60 px-3 py-2">
                        <div className="min-w-0">
                          <p className="text-xs font-mono text-muted-foreground">{item.id}</p>
                          <p className="mt-0.5 line-clamp-2 text-sm leading-6 text-foreground">{itemStem(item)}</p>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="shrink-0 rounded-full"
                          onClick={() => startEdit(stage.id, stage.type as StageKind, item)}
                        >
                          编辑
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )
          })}
        </CardContent>
      </Card>

      {draft && draftStage && (
        <Card>
          <CardHeader>
            <CardTitle>{draft.mode === "add" ? "新增题目" : "编辑题目"} · {draft.stageId} / {draft.itemId}</CardTitle>
            <CardDescription>
              已上线题目的 id 不可改（存档复习队列按 id 记录）。保存后同时写入仓库源文件与线上文件。
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {draft.stageType === "match" && (
              <>
                <label className="block space-y-1.5 text-sm font-medium">
                  <span>引语（题干，至少 10 个字，写具体场景，不要只写定义）</span>
                  <Textarea
                    rows={3}
                    value={String(draft.item.text || "")}
                    onChange={(e) => setDraft({ ...draft, item: { ...draft.item, text: e.target.value } })}
                  />
                </label>
                <label className="block space-y-1.5 text-sm font-medium">
                  <span>答案概念（concepts）</span>
                  <select
                    value={String(draft.item.answer || "")}
                    onChange={(e) => setDraft({ ...draft, item: { ...draft.item, answer: e.target.value } })}
                    className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="">请选择…</option>
                    {((draftStage as { concepts?: string[] }).concepts || []).map((c) => (
                      <option key={c} value={c}>{c}{terms[c] ? `（${terms[c].term}）` : ""}</option>
                    ))}
                  </select>
                </label>
              </>
            )}
            {(draft.stageType === "quiz" || draft.stageType === "fill") && (
              <>
                <label className="block space-y-1.5 text-sm font-medium">
                  <span>题干（至少 15 个字，写真实业务场景，不要只考定义）</span>
                  <Textarea
                    rows={3}
                    value={String(draft.item.prompt || "")}
                    onChange={(e) => setDraft({ ...draft, item: { ...draft.item, prompt: e.target.value } })}
                  />
                </label>
                <div className="space-y-2">
                  <p className="text-sm font-medium">选项（至少 2 个，答案在其中）</p>
                  {(draft.item.options || []).map((opt, oi) => (
                    <div key={opt.id} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="quiz-answer"
                        aria-label={`把 ${opt.id} 设为答案`}
                        checked={draft.item.answer === opt.id}
                        onChange={() => setDraft({ ...draft, item: { ...draft.item, answer: opt.id } })}
                      />
                      <span className="w-8 shrink-0 font-mono text-xs text-muted-foreground">{opt.id}</span>
                      <Input
                        value={opt.text}
                        onChange={(e) => {
                          const options = (draft.item.options || []).map((o, j) => (j === oi ? { ...o, text: e.target.value } : o))
                          setDraft({ ...draft, item: { ...draft.item, options } })
                        }}
                        placeholder="选项文字"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const options = (draft.item.options || []).filter((_, j) => j !== oi)
                          setDraft({ ...draft, item: { ...draft.item, options, answer: draft.item.answer === opt.id ? options[0]?.id || "" : draft.item.answer } })
                        }}
                      >
                        删除
                      </Button>
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="rounded-full"
                    onClick={() => {
                      const options = [...(draft.item.options || [])]
                      const n = options.length + 1
                      options.push({ id: `o${n}`, text: "" })
                      setDraft({ ...draft, item: { ...draft.item, options } })
                    }}
                  >
                    增加选项
                  </Button>
                </div>
              </>
            )}
            {draft.stageType === "sort" && (
              <>
                <label className="block space-y-1.5 text-sm font-medium">
                  <span>步骤文字</span>
                  <Textarea
                    rows={2}
                    value={String(draft.item.text || "")}
                    onChange={(e) => setDraft({ ...draft, item: { ...draft.item, text: e.target.value } })}
                  />
                </label>
                <label className="block space-y-1.5 text-sm font-medium">
                  <span>note 讲解</span>
                  <Textarea
                    rows={2}
                    value={String(draft.item.note || "")}
                    onChange={(e) => setDraft({ ...draft, item: { ...draft.item, note: e.target.value } })}
                  />
                </label>
              </>
            )}
            {draft.stageType !== "sort" && (
              <>
                <label className="block space-y-1.5 text-sm font-medium">
                  <span>关联术语 term_ids（逗号分隔，须在术语库里存在）</span>
                  <Input
                    value={(draft.item.term_ids || []).join(", ")}
                    onChange={(e) => setDraft({
                      ...draft,
                      item: { ...draft.item, term_ids: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) },
                    })}
                    placeholder="例如：work_order, reporting"
                  />
                </label>
                <div className="space-y-3 rounded-xl border border-border/70 p-4">
                  <p className="text-sm font-medium">答错讲解（三句话，一个都不能省）</p>
                  {(["factory", "data", "consultant"] as const).map((key) => (
                    <label key={key} className="block space-y-1.5 text-sm font-medium">
                      <span>
                        {key === "factory" ? "factory（现实后果）" : key === "data" ? "data（数据道理）" : "consultant（业务道理：为什么这么做，至少 15 个字）"}
                      </span>
                      <Textarea
                        rows={2}
                        value={String(draft.item.feedback?.[key] || "")}
                        onChange={(e) => setDraft({
                          ...draft,
                          item: { ...draft.item, feedback: { factory: "", data: "", consultant: "", ...draft.item.feedback, [key]: e.target.value } },
                        })}
                      />
                    </label>
                  ))}
                </div>
              </>
            )}
            <label className="flex items-start gap-2 rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm leading-6">
              <input
                type="checkbox"
                checked={qualityConfirmed}
                onChange={(e) => setQualityConfirmed(e.target.checked)}
                className="mt-1 h-4 w-4 shrink-0"
              />
              <span>
                我确认这道题符合出题标准：贴近现实场景、从业者能看懂选对；讲清了业务道理（为什么这么做）；
                不是靠抠字眼、纯记忆定义就能蒙对的题。
              </span>
            </label>
            {saveError && <p role="alert" className="text-sm text-destructive">{saveError}</p>}
            <div className="flex flex-wrap gap-2">
              <Button type="button" disabled={saving || !qualityConfirmed} onClick={() => void saveDraft()} className="rounded-full">
                {saving ? "保存中…" : draft.mode === "add" ? "新增题目" : "保存修改"}
              </Button>
              {draft.mode === "update" && (
                <Button type="button" variant="destructive" disabled={saving} onClick={() => void deleteDraft()} className="rounded-full">
                  删除这道题
                </Button>
              )}
              <Button type="button" variant="outline" disabled={saving} onClick={() => setDraft(null)} className="rounded-full">
                取消
              </Button>
            </div>
            {!qualityConfirmed && (
              <p className="text-xs text-muted-foreground">勾选上方确认后才能保存（服务端也会校验）。</p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
