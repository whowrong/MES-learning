import { ArrowLeft, ArrowRight, Clapperboard } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ILLUSTRATIONS } from "@/components/illustrations"
import type { LevelDef, TermDef } from "@/content/loader"
import { renderStoryText } from "./StoryText"

interface StoryIntroProps {
  level: LevelDef
  terms: Record<string, TermDef>
  storyIdx: number
  storyTotal: number
  onNext: () => void
  onOpenTerm: (termId: string) => void
  /** 回章节地图（可选；不传则不显示返回按钮） */
  onBack?: () => void
}

/**
 * 章节记忆图：开场先给三张图建立心智模型，再进练习。
 * 每章挑能串起全章主线的三个术语（须已挂 illustration），caption 是记住的顺序口诀。
 */
const CHAPTER_MEMORY_MAPS: Record<number, { id: string; caption: string }[]> = {
  // 第2章主线：先并码（一物一码）→ 再统一单位口径 → 洗净才进正式库
  2: [
    { id: "one_item_two_codes", caption: "先并码：一物一码" },
    { id: "unit_mixed", caption: "再统一单位口径" },
    { id: "data_cleaning", caption: "洗净才进正式库" },
  ],
  // 第3章主线：物料先落户（主档）→ BOM 建成一棵树 → 工艺路线铺成一条路
  3: [
    { id: "material_master", caption: "先落户：物料主档" },
    { id: "bom", caption: "再建成一棵树" },
    { id: "process_route", caption: "最后铺成一条路" },
  ],
  // 第4章主线：派工落地 → 合格/不良分开报 → 按报工数倒冲扣料
  4: [
    { id: "dispatch", caption: "先派到班组" },
    { id: "yield_rate", caption: "合格不良分开报" },
    { id: "backflush", caption: "报工触发倒冲" },
  ],
  5: [
    { id: "inventory", caption: "先核账实" },
    { id: "lot_batch", caption: "沿批次追溯" },
    { id: "rework", caption: "返工要复检" },
  ],
  // 第7章主线：先调通接口（登录带凭证）→ 再核遥测新鲜与落库 → 最后分清取数三路、事件主动推回
  7: [
    { id: "rest_api", caption: "先调通：带凭证发请求" },
    { id: "telemetry", caption: "再核对：新鲜、状态、对数" },
    { id: "webhook", caption: "最后分清三路取数" },
  ],
}

/** 开场剧情：逐段展示，{{term}} 渲染成术语标注，末段按钮进入第一关 */
export function StoryIntro({ level, terms, storyIdx, storyTotal, onNext, onOpenTerm, onBack }: StoryIntroProps) {
  const isLast = storyIdx + 1 >= storyTotal
  return (
    <section className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="rounded-2xl bg-card p-5 shadow-md animate-in fade-in slide-in-from-bottom-4 duration-500 sm:p-8">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          {onBack && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onBack}
              className="-ml-2 min-h-[44px] shrink-0 rounded-full focus-visible:shadow-[var(--focus-ring)]"
            >
              <ArrowLeft className="mr-1 h-4 w-4" />
              返回
            </Button>
          )}
          <Clapperboard className="h-4 w-4 text-primary" />
          开场剧情 · {storyIdx + 1} / {storyTotal}
        </div>
        <p
          key={storyIdx}
          className="mt-4 text-lg leading-8 text-foreground animate-in fade-in duration-300"
        >
          {renderStoryText(level.story[storyIdx] ?? "", terms, onOpenTerm)}
        </p>
        {CHAPTER_MEMORY_MAPS[level.chapter] && (
          <div className="mt-7 rounded-2xl border border-border bg-background/65 p-4 sm:p-5">
            <div className="mb-3">
              <h2 className="font-semibold text-foreground">本章记忆图</h2>
              <p className="mt-1 text-xs text-muted-foreground">点标题打开术语卡，配合图示记住本章主线。</p>
            </div>
            <div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {CHAPTER_MEMORY_MAPS[level.chapter].map(({ id, caption }) => {
                const term = terms[id]
                const Illustration = term?.illustration ? ILLUSTRATIONS[term.illustration] : undefined
                if (!term) return null
                return (
                  <article key={id} className="min-w-0 overflow-hidden rounded-xl border border-border bg-card p-3 shadow-sm">
                    <button
                      type="button"
                      onClick={() => onOpenTerm(id)}
                      className="-my-2 inline-flex min-h-[44px] items-center rounded-sm py-2 text-left text-sm font-semibold text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {term.term}
                    </button>
                    <p className="mt-1 text-xs text-muted-foreground">{caption}</p>
                    {Illustration && <div className="mt-2 min-w-0"><Illustration /></div>}
                  </article>
                )
              })}
            </div>
          </div>
        )}
        {/* 操作区吸底：卡片再长，继续/开始闯关也常驻可见，不用滚到底才能点 */}
        <div className="sticky bottom-0 -mx-5 -mb-5 mt-6 flex items-center justify-between gap-3 rounded-b-2xl border-t border-border/60 bg-card px-5 pb-5 pt-4 sm:-mx-8 sm:-mb-8 sm:px-8 sm:pb-8">
          <div className="flex gap-1.5" aria-hidden>
            {level.story.map((_, i) => (
              <span
                key={i}
                className={`h-2 w-2 rounded-full ${i <= storyIdx ? "bg-primary" : "bg-muted"}`}
              />
            ))}
          </div>
          <Button
            onClick={onNext}
            className="rounded-full bg-primary text-primary-foreground hover:scale-105 focus-visible:shadow-[var(--focus-ring)]"
          >
            {isLast ? "开始闯关" : "继续"}
            <ArrowRight className="ml-1 h-4 w-4" />
          </Button>
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-muted-foreground">
        带底色的词是术语标注，点开能看到车间大白话解释
      </p>
    </section>
  )
}
