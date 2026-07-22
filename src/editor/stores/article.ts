import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { generateImage } from '@/editor/lib/ai-image'
import { storageGet, storageSet } from '@/editor/lib/storage'
import type { Settings } from '@/editor/stores/settings'
import {
  AI_MARKER_RE,
  LEGACY_MARKER_RE,
  countAiMarkers,
  collectUsedAssetNames,
  extFromDataUrl,
  remapAiRecords,
  sanitizeAssetBaseName,
  uniqueAssetFileName,
} from '@/editor/lib/image-markers'

const ARTICLES_KEY = 'autogzh:articles'
const CURRENT_KEY = 'autogzh:current-article'

export type MarkerStatus = 'idle' | 'loading' | 'error'

export interface ArticleMeta {
  title: string
  author: string
  digest: string
}

export interface ArticleData {
  id: string
  content: string
  meta: ArticleMeta
  /** Local markdown images: filename (`1.jpg`) → dataURL. */
  assets: Record<string, string>
  /** AI marker images by document-order index among `[AI配图](...)`. */
  aiImages: Record<number, string>
  aiStatus: Record<number, MarkerStatus>
  aiError: Record<number, string>
  updatedAt: number
}

function shiftRecord<T>(map: Record<number, T>, fromIndex: number, delta: number): Record<number, T> {
  const next: Record<number, T> = {}
  for (const [k, v] of Object.entries(map)) {
    const i = Number(k)
    if (Number.isNaN(i)) continue
    next[i >= fromIndex ? i + delta : i] = v
  }
  return next
}

const DEFAULT_CONTENT = `# 欢迎使用公众号渲染发布助手

在这里用 Markdown 编写文章，右侧实时预览公众号效果。

## 配图

AI 配图用标记（括号内是提示词，可先留空再点预览生成）：

[AI配图](日落时分的海滩，金色余晖)

本地图片点左侧工具栏「插入本地图片」，会按文件名写入，例如：![风景](风景.jpg)。

## 一键发布

编辑完成后点击左侧工具栏的"发布"按钮，自动填入公众号图文编辑器，由你最后确认发布。
`

function newId(): string {
  return `a_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

function blankArticle(): ArticleData {
  return {
    id: newId(),
    content: DEFAULT_CONTENT,
    meta: { title: '', author: '', digest: '' },
    assets: {},
    aiImages: {},
    aiStatus: {},
    aiError: {},
    updatedAt: Date.now(),
  }
}

/** Migrate legacy `[此处配图]` + markerImages into the new syntax/storage. */
function migrateArticle(raw: Record<string, unknown>): ArticleData {
  const base = blankArticle()
  const id = typeof raw.id === 'string' ? raw.id : base.id
  const meta = (raw.meta as ArticleMeta) ?? base.meta
  const updatedAt = typeof raw.updatedAt === 'number' ? raw.updatedAt : Date.now()

  // Already on new schema.
  if (raw.assets || raw.aiImages || (typeof raw.content === 'string' && /\[AI配图\]\(/.test(raw.content))) {
    return {
      id,
      content: typeof raw.content === 'string' ? raw.content : base.content,
      meta: { title: meta.title ?? '', author: meta.author ?? '', digest: meta.digest ?? '' },
      assets: (raw.assets as Record<string, string>) ?? {},
      aiImages: (raw.aiImages as Record<number, string>) ?? {},
      aiStatus: (raw.aiStatus as Record<number, MarkerStatus>) ?? {},
      aiError: (raw.aiError as Record<number, string>) ?? {},
      updatedAt,
    }
  }

  let content = typeof raw.content === 'string' ? raw.content : ''
  const oldImages = (raw.markerImages as Record<number, string>) ?? {}
  const oldSources = (raw.markerSources as Record<number, 'ai' | 'local'>) ?? {}
  const oldStatus = (raw.markerStatus as Record<number, MarkerStatus>) ?? {}
  const oldError = (raw.markerError as Record<number, string>) ?? {}

  const assets: Record<string, string> = {}
  const aiImages: Record<number, string> = {}
  const aiStatus: Record<number, MarkerStatus> = {}
  const aiError: Record<number, string> = {}
  let markerIdx = 0
  let aiIdx = 0
  let localNo = 1

  content = content.replace(LEGACY_MARKER_RE, (_full, prompt?: string) => {
    const i = markerIdx++
    const source = oldSources[i] ?? 'ai'
    const dataUrl = oldImages[i]
    if (source === 'local' && dataUrl) {
      const ext = extFromDataUrl(dataUrl)
      const name = `${localNo++}.${ext}`
      assets[name] = dataUrl
      return `![](${name})`
    }
    const p = (prompt ?? '').trim()
    if (dataUrl) aiImages[aiIdx] = dataUrl
    if (oldStatus[i]) aiStatus[aiIdx] = oldStatus[i]
    if (oldError[i]) aiError[aiIdx] = oldError[i]
    aiIdx += 1
    return `[AI配图](${p})`
  })

  // Also upgrade bare default content samples if any remain.
  if (!content.trim()) content = DEFAULT_CONTENT

  return {
    id,
    content,
    meta: { title: meta.title ?? '', author: meta.author ?? '', digest: meta.digest ?? '' },
    assets,
    aiImages,
    aiStatus,
    aiError,
    updatedAt,
  }
}

function deriveTitle(content: string): string {
  const m = /^\s*#\s+(.+)$/m.exec(content)
  return m ? m[1].trim() : '未命名文章'
}

async function loadArticles(): Promise<{ articles: Record<string, ArticleData>; currentId: string }> {
  try {
    const [map, cid] = await Promise.all([
      storageGet<Record<string, Record<string, unknown>>>(ARTICLES_KEY),
      storageGet<string>(CURRENT_KEY),
    ])
    if (map && typeof map === 'object' && Object.keys(map).length > 0) {
      const articles: Record<string, ArticleData> = {}
      for (const [id, raw] of Object.entries(map)) {
        articles[id] = migrateArticle({ ...raw, id })
      }
      return { articles, currentId: (cid ?? Object.keys(articles)[0]) as string }
    }
  } catch (err) {
    console.warn('[autogzh] load articles failed:', err)
  }
  const first = blankArticle()
  return { articles: { [first.id]: first }, currentId: first.id }
}

export const useArticleStore = defineStore('article', () => {
  const articles = ref<Record<string, ArticleData>>({})
  const currentId = ref<string>('')
  const loaded = ref(false)
  let persistTimer: ReturnType<typeof setTimeout> | null = null

  const current = computed(() => articles.value[currentId.value])

  const content = computed<string>({
    get: () => current.value?.content ?? '',
    set: (v) => {
      applyContent(v)
    },
  })

  const meta = computed<ArticleMeta>(() => current.value?.meta ?? { title: '', author: '', digest: '' })

  const assets = computed<Record<string, string>>({
    get: () => current.value?.assets ?? {},
    set: (v) => {
      if (current.value) {
        current.value.assets = v
        current.value.updatedAt = Date.now()
        schedulePersist()
      }
    },
  })

  const aiImages = computed<Record<number, string>>({
    get: () => current.value?.aiImages ?? {},
    set: (v) => {
      if (current.value) {
        current.value.aiImages = v
        current.value.updatedAt = Date.now()
        schedulePersist()
      }
    },
  })

  const aiStatus = computed<Record<number, MarkerStatus>>({
    get: () => current.value?.aiStatus ?? {},
    set: (v) => {
      if (current.value) current.value.aiStatus = v
    },
  })

  const aiError = computed<Record<number, string>>({
    get: () => current.value?.aiError ?? {},
    set: (v) => {
      if (current.value) current.value.aiError = v
    },
  })

  /** @deprecated alias kept for a few call sites during transition */
  const markerImages = aiImages
  const markerStatus = aiStatus
  const markerError = aiError

  const wordCount = computed(() => {
    const stripped = content.value
      .replace(AI_MARKER_RE, '')
      .replace(LEGACY_MARKER_RE, '')
      .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
      .replace(/\s+/g, '')
    return stripped.length
  })

  const articleList = computed(() =>
    Object.values(articles.value)
      .map((a) => ({
        id: a.id,
        title: a.meta.title || deriveTitle(a.content),
        updatedAt: a.updatedAt,
        isCurrent: a.id === currentId.value,
      }))
      .sort((a, b) => b.updatedAt - a.updatedAt),
  )

  const title = computed<string>(() => meta.value.title || deriveTitle(content.value))

  function schedulePersist(): void {
    if (persistTimer) clearTimeout(persistTimer)
    persistTimer = setTimeout(() => {
      void persist()
    }, 300)
  }

  async function persist(): Promise<void> {
    try {
      await storageSet(ARTICLES_KEY, articles.value)
      await storageSet(CURRENT_KEY, currentId.value)
    } catch (err) {
      console.warn('[autogzh] persist articles failed:', err)
    }
  }

  async function init(): Promise<void> {
    const { articles: map, currentId: cid } = await loadArticles()
    articles.value = map
    currentId.value = cid
    loaded.value = true
  }

  function applyContent(value: string): void {
    if (!current.value) return
    const prev = current.value.content
    if (prev === value) return
    // Keep images for markers that still exist; drop orphans when markers are deleted.
    current.value.aiImages = remapAiRecords(prev, value, current.value.aiImages)
    current.value.aiStatus = remapAiRecords(prev, value, current.value.aiStatus)
    current.value.aiError = remapAiRecords(prev, value, current.value.aiError)
    current.value.content = value
    current.value.updatedAt = Date.now()
    schedulePersist()
  }

  function setContent(value: string): void {
    applyContent(value)
  }

  function setMeta(patch: Partial<ArticleMeta>): void {
    if (current.value) {
      current.value.meta = { ...current.value.meta, ...patch }
      current.value.updatedAt = Date.now()
      schedulePersist()
    }
  }

  function shiftAiFrom(fromIndex: number, delta: number): void {
    if (!current.value || delta === 0) return
    aiImages.value = shiftRecord(aiImages.value, fromIndex, delta)
    aiStatus.value = shiftRecord(aiStatus.value, fromIndex, delta)
    aiError.value = shiftRecord(aiError.value, fromIndex, delta)
  }

  function setAiImage(index: number, dataUrl: string): void {
    if (!current.value) return
    aiImages.value = { ...aiImages.value, [index]: dataUrl }
    const st = { ...aiStatus.value }
    delete st[index]
    aiStatus.value = st
    const er = { ...aiError.value }
    delete er[index]
    aiError.value = er
  }

  function setAsset(fileName: string, dataUrl: string): void {
    assets.value = { ...assets.value, [fileName]: dataUrl }
  }

  function removeAsset(fileName: string): void {
    const next = { ...assets.value }
    delete next[fileName]
    assets.value = next
  }

  /** Insert `[AI配图](prompt)` at cursor; shifts AI image indices. */
  function insertAiMarker(opts: {
    start: number
    end?: number
    prompt?: string
    /** Ensure own lines so markdown-it block rule matches (default true). */
    asBlock?: boolean
  }): { index: number; caret: number } {
    if (!current.value) return { index: -1, caret: 0 }
    const end = opts.end ?? opts.start
    const prompt = opts.prompt ?? ''
    const marker = `[AI配图](${prompt})`
    const before = current.value.content.slice(0, opts.start)
    const after = current.value.content.slice(end)
    const asBlock = opts.asBlock !== false

    let prefix = ''
    let suffix = ''
    if (asBlock) {
      if (before.length > 0 && !before.endsWith('\n')) prefix = '\n\n'
      else if (before.length > 0 && !before.endsWith('\n\n')) prefix = '\n'
      if (after.length > 0 && !after.startsWith('\n')) suffix = '\n\n'
      else if (after.length > 0 && !after.startsWith('\n\n')) suffix = '\n'
    }

    const index = countAiMarkers(before)
    shiftAiFrom(index, 1)
    current.value.content = before + prefix + marker + suffix + after
    current.value.updatedAt = Date.now()
    schedulePersist()
    const caret = before.length + prefix.length + '[AI配图]('.length
    return { index, caret }
  }

  /** Insert a local image as `![name](name.ext)` using the display/file name. */
  function insertLocalImage(opts: {
    start: number
    end?: number
    dataUrl: string
    ext?: string
    /** Original file name or UI label; truncated to 20 chars for the asset key. */
    preferredName?: string
  }): string {
    if (!current.value) return ''
    const end = opts.end ?? opts.start
    const ext = opts.ext ?? extFromDataUrl(opts.dataUrl)
    const base = sanitizeAssetBaseName(opts.preferredName || 'img')
    const used = collectUsedAssetNames(current.value.content, current.value.assets)
    const fileName = uniqueAssetFileName(base, ext, used)
    const snippet = `![${base}](${fileName})`
    const before = current.value.content.slice(0, opts.start)
    const after = current.value.content.slice(end)
    current.value.content = before + snippet + after
    current.value.assets = { ...current.value.assets, [fileName]: opts.dataUrl }
    current.value.updatedAt = Date.now()
    schedulePersist()
    return fileName
  }

  async function generateForMarker(index: number, prompt: string, settings: Settings): Promise<void> {
    if (!current.value) return
    const id = current.value.id
    aiStatus.value = { ...aiStatus.value, [index]: 'loading' }
    const err = { ...aiError.value }
    delete err[index]
    aiError.value = err
    try {
      const result = await generateImage(settings, { prompt, size: settings.imageSize })
      if (articles.value[id] !== current.value) return
      setAiImage(index, result.dataUrl)
      aiStatus.value = { ...aiStatus.value, [index]: 'idle' }
    } catch (e) {
      if (articles.value[id] !== current.value) return
      aiStatus.value = { ...aiStatus.value, [index]: 'error' }
      aiError.value = { ...aiError.value, [index]: e instanceof Error ? e.message : String(e) }
    }
  }

  function clearAiImage(index: number): void {
    const imgs = { ...aiImages.value }
    delete imgs[index]
    aiImages.value = imgs
    const st = { ...aiStatus.value }
    delete st[index]
    aiStatus.value = st
    const er = { ...aiError.value }
    delete er[index]
    aiError.value = er
  }

  function exportAiImages(): Map<number, string> {
    return new Map(Object.entries(aiImages.value).map(([k, v]) => [Number(k), v]))
  }

  /** First available image for cover: earliest local asset ref, else first AI image. */
  function firstImageDataUrl(): string | undefined {
    const refs = [...content.value.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)].map((m) => m[1])
    for (const ref of refs) {
      if (assets.value[ref]) return assets.value[ref]
    }
    const keys = Object.keys(aiImages.value).map(Number).sort((a, b) => a - b)
    if (keys.length) return aiImages.value[keys[0]]
    return undefined
  }

  function createArticle(): void {
    const a = blankArticle()
    articles.value = { ...articles.value, [a.id]: a }
    currentId.value = a.id
    void persist()
  }

  function importArticle(markdown: string): void {
    const a = blankArticle()
    a.content = markdown ?? ''
    articles.value = { ...articles.value, [a.id]: a }
    currentId.value = a.id
    void persist()
  }

  function switchArticle(id: string): void {
    if (!articles.value[id] || id === currentId.value) return
    currentId.value = id
    void persist()
  }

  function deleteArticle(id: string): void {
    if (!articles.value[id]) return
    const next = { ...articles.value }
    delete next[id]
    if (Object.keys(next).length === 0) {
      const fresh = blankArticle()
      next[fresh.id] = fresh
      currentId.value = fresh.id
    } else if (id === currentId.value) {
      currentId.value = Object.keys(next)[0]
    }
    articles.value = next
    void persist()
  }

  return {
    articles,
    currentId,
    loaded,
    content,
    meta,
    assets,
    aiImages,
    aiStatus,
    aiError,
    markerImages,
    markerStatus,
    markerError,
    wordCount,
    articleList,
    title,
    init,
    setContent,
    setMeta,
    setAiImage,
    setAsset,
    removeAsset,
    insertAiMarker,
    insertLocalImage,
    generateForMarker,
    clearAiImage,
    clearMarker: clearAiImage,
    setMarkerImage: (index: number, dataUrl: string) => setAiImage(index, dataUrl),
    exportAiImages,
    exportMarkerImages: exportAiImages,
    firstImageDataUrl,
    createArticle,
    importArticle,
    switchArticle,
    deleteArticle,
  }
})
