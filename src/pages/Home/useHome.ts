import { useCallback, useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { pb, pbFetch, getPocketBaseUrl } from "@/lib/pb"
import {
  CHAPTERS,
  GAUGE_DEFS,
  buildDefaultProgress,
  type ChapterDef,
  type ChapterState,
  type GaugeValue,
  type ProgressRecord,
} from "@/content/chapters"
import { computeStreak } from "@/game/streak"
import { getContinueChapter } from "@/game/continueChapter"
import { isSandboxUnlocked, sandboxLockMessage } from "@/game/sandbox"

function progressApi(): string {
  return `${getPocketBaseUrl()}/api/player_progress`
}

/** 从任意返回体里安全抽取进度字段（缺字段用默认值兜底） */
function normalizeRecord(raw: Partial<ProgressRecord> & { id?: string }): ProgressRecord {
  const fallback = buildDefaultProgress()
  const normalized: ProgressRecord = {
    id: raw.id,
    user: raw.user ?? undefined,
    chapter_status: raw.chapter_status ?? fallback.chapter_status,
    gauges: raw.gauges ?? fallback.gauges,
    review_queue: Array.isArray(raw.review_queue) ? raw.review_queue : [],
    term_mastery: raw.term_mastery ?? {},
    review_state: raw.review_state ?? {},
    study_days: Array.isArray(raw.study_days) ? raw.study_days : [],
    interview_history: Array.isArray(raw.interview_history) ? raw.interview_history : [],
    factory_history: Array.isArray(raw.factory_history) ? raw.factory_history : [],
    ops_history: Array.isArray(raw.ops_history) ? raw.ops_history : [],
    db_history: Array.isArray(raw.db_history) ? raw.db_history : [],
    career_history: Array.isArray(raw.career_history) ? raw.career_history : [],
    delivery_history: Array.isArray(raw.delivery_history) ? raw.delivery_history : [],
    delivery_workspace:
      raw.delivery_workspace && typeof raw.delivery_workspace === "object" ? raw.delivery_workspace : {},
    last_route: raw.last_route ?? "/home",
  }
  return normalized
}

export function useHome() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")
  const [recordId, setRecordId] = useState("")
  const [chapterState, setChapterState] = useState<Record<string, ChapterState>>({})
  const [gauges, setGauges] = useState<Record<string, GaugeValue>>({})
  const [reviewCount, setReviewCount] = useState(0)
  const [studyDays, setStudyDays] = useState<string[]>([])
  const [interviewCount, setInterviewCount] = useState(0)
  const [factoryCount, setFactoryCount] = useState(0)
  const [opsCount, setOpsCount] = useState(0)
  const [dbCount, setDbCount] = useState(0)
  const [careerCount, setCareerCount] = useState(0)
  const [deliveryCount, setDeliveryCount] = useState(0)
  // 锁定章节提示弹窗（点未开放章节卡时）
  const [lockedChapter, setLockedChapter] = useState<ChapterDef | null>(null)
  // 施工中 / 未解锁提示弹窗（目标页面尚未上线或前置条件未达成时，避免跳白屏）
  const [notice, setNotice] = useState<{ title: string; body: string; tone: "locked" | "construction" } | null>(null)

  const applyRecord = useCallback((rec: ProgressRecord) => {
    setChapterState(rec.chapter_status)
    setGauges(rec.gauges)
    setReviewCount(rec.review_queue.length)
    setStudyDays(rec.study_days ?? [])
    setInterviewCount((rec.interview_history ?? []).length)
    setFactoryCount((rec.factory_history ?? []).length)
    setOpsCount((rec.ops_history ?? []).length)
    setDbCount((rec.db_history ?? []).length)
    setCareerCount((rec.career_history ?? []).length)
    setDeliveryCount((rec.delivery_history ?? []).length)
    if (rec.id) setRecordId(rec.id)
  }, [])

  useEffect(() => {
    let cancelled = false
    // 上一次加载是否失败（未登录时读存档会 401）。登录成功后要自动重读，
    // 否则“存档读取失败”会一直挂着，哪怕登录已经成功。
    let loadFailed = false
    async function loadProgress() {
      const fallback = buildDefaultProgress()
      try {
        const listRes = await pbFetch(progressApi())
        if (!listRes.ok) throw new Error(`HTTP ${listRes.status}`)
        const listData = await listRes.json()
        const items: Array<Partial<ProgressRecord> & { id?: string }> = Array.isArray(listData?.items)
          ? listData.items
          : []
        if (items.length > 0) {
          loadFailed = false
          if (!cancelled) applyRecord(normalizeRecord(items[0]))
          return
        }
        // 无存档：创建默认进度
        const createRes = await pbFetch(progressApi(), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(fallback),
        })
        if (!createRes.ok) throw new Error(`HTTP ${createRes.status}`)
        const created = await createRes.json()
        loadFailed = false
        if (!cancelled) applyRecord(normalizeRecord({ ...fallback, id: created?.id ?? created?.record?.id }))
      } catch {
        // 存档读取失败不阻塞首页：用默认值展示，给出可重试提示
        if (!cancelled) {
          loadFailed = true
          applyRecord(fallback)
          setLoadError("存档读取失败，当前按新游戏展示；点击右上角按钮可重试。")
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    loadProgress()
    const unsubscribeAuth = pb.authStore.onChange(() => {
      if (!cancelled && loadFailed && pb.authStore.isValid) {
        loadFailed = false
        setLoadError("")
        setLoading(true)
        void loadProgress()
      }
    })
    return () => {
      cancelled = true
      unsubscribeAuth()
    }
  }, [applyRecord])

  const retryLoad = useCallback(async () => {
    setLoadError("")
    setLoading(true)
    try {
      const res = await pbFetch(progressApi())
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      const items: Array<Partial<ProgressRecord> & { id?: string }> = Array.isArray(data?.items) ? data.items : []
      if (items.length > 0) applyRecord(normalizeRecord(items[0]))
    } catch {
      setLoadError("存档还是读不出来，稍后再试；不影响先看章节地图。")
    } finally {
      setLoading(false)
    }
  }, [applyRecord])

  const openChapter = useCallback((ch: ChapterDef) => {
    // 独立模块直接进，不查关卡解锁状态。
    if (ch.route) {
      navigate(ch.route)
      return
    }
    const state = chapterState[String(ch.id)] ?? (ch.playable ? "open" : "locked")
    if (state === "locked" || !ch.playable) {
      setLockedChapter(ch)
      return
    }
    navigate(`/level?ch=${ch.id}`)
  }, [chapterState, navigate])

  const continueProgress = useCallback(() => {
    // 继续到最近尚未通关的可玩章节；全部通关后回到最后一章。
    const chapter = getContinueChapter(CHAPTERS, chapterState)
    if (chapter) openChapter(chapter)
  }, [chapterState, openChapter])

  const openGlossary = useCallback(() => {
    navigate("/glossary")
  }, [navigate])

  const openInterview = useCallback(() => {
    navigate("/interview")
  }, [navigate])

  const openFactoryTypes = useCallback(() => {
    navigate("/factory-types")
  }, [navigate])

  const openOpsTraining = useCallback(() => {
    navigate("/ops-training")
  }, [navigate])

  const openDbTraining = useCallback(() => {
    navigate("/db-training")
  }, [navigate])

  const openCareerPrep = useCallback(() => {
    navigate("/career-prep")
  }, [navigate])

  const openDelivery = useCallback(() => {
    navigate("/delivery")
  }, [navigate])

  const openDebug = useCallback(() => {
    navigate("/debug")
  }, [navigate])

  // 自由沙盘：第三章「建模与配置」通关后开放。
  // 判据只有一条（站内文案一直这么写），不擅自放宽；没通关就把差哪一条说清楚。
  const sandboxUnlocked = isSandboxUnlocked(chapterState)

  const openSandbox = useCallback(() => {
    if (isSandboxUnlocked(chapterState)) {
      navigate("/sandbox")
      return
    }
    setNotice({
      title: "自由沙盘",
      body: sandboxLockMessage(chapterState),
      tone: "locked",
    })
  }, [chapterState, navigate])

  const closeDialogs = useCallback(() => {
    setLockedChapter(null)
    setNotice(null)
  }, [])

  const gaugeViews = GAUGE_DEFS.map((def) => {
    const gv = gauges[def.key] ?? { value: def.defaultValue }
    const delta = typeof gv.prev === "number" ? gv.value - gv.prev : 0
    const view = { def, value: gv.value, delta }
    return view
  })

  const streak = computeStreak(studyDays, Date.now())

  return {
    loading,
    loadError,
    recordId,
    chapters: CHAPTERS,
    chapterState,
    gaugeViews,
    streak,
    reviewCount,
    interviewCount,
    factoryCount,
    opsCount,
    dbCount,
    lockedChapter,
    notice,
    sandboxUnlocked,
    openChapter,
    continueProgress,
    openGlossary,
    openInterview,
    openFactoryTypes,
    openOpsTraining,
    openDbTraining,
    openCareerPrep,
    openDelivery,
    careerCount,
    deliveryCount,
    openDebug,
    openSandbox,
    closeDialogs,
    retryLoad,
  }
}
