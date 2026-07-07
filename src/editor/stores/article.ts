import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { generateImage } from '@/editor/lib/ai-image'
import { storageGet, storageSet } from '@/editor/lib/storage'
import type { Settings } from '@/editor/stores/settings'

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
  markerImages: Record<number, string>
  markerStatus: Record<number, MarkerStatus>
  markerError: Record<number, string>
  updatedAt: number
}

const DEFAULT_CONTENT = `# 欢迎使用公众号渲染发布助手

在这里用 Markdown 编写文章，右侧实时预览公众号效果。

## AI 配图

写文章时在需要配图的位置插入标记：

[此处配图]

也可以带提示词：

[此处配图：日落时分的海滩，金色余晖]

点击预览区中的标记即可生成配图。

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
    markerImages: {},
    markerStatus: {},
    markerError: {},
    updatedAt: Date.now(),
  }
}

function deriveTitle(content: string): string {
  const m = /^\s*#\s+(.+)$/m.exec(content)
  return m ? m[1].trim() : '未命名文章'
}

async function loadArticles(): Promise<{ articles: Record<string, ArticleData>; currentId: string }> {
  try {
    const [map, cid] = await Promise.all([
      storageGet<Record<string, ArticleData>>(ARTICLES_KEY),
      storageGet<string>(CURRENT_KEY),
    ])
    if (map && typeof map === 'object' && Object.keys(map).length > 0) {
      return { articles: map, currentId: (cid ?? Object.keys(map)[0]) as string }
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
      if (current.value) {
        current.value.content = v
        current.value.updatedAt = Date.now()
        schedulePersist()
      }
    },
  })

  const meta = computed<ArticleMeta>(() => current.value?.meta ?? { title: '', author: '', digest: '' })

  const markerImages = computed<Record<number, string>>({
    get: () => current.value?.markerImages ?? {},
    set: (v) => {
      if (current.value) {
        current.value.markerImages = v
        current.value.updatedAt = Date.now()
        schedulePersist()
      }
    },
  })

  const markerStatus = computed<Record<number, MarkerStatus>>({
    get: () => current.value?.markerStatus ?? {},
    set: (v) => {
      if (current.value) current.value.markerStatus = v
    },
  })

  const markerError = computed<Record<number, string>>({
    get: () => current.value?.markerError ?? {},
    set: (v) => {
      if (current.value) current.value.markerError = v
    },
  })

  const wordCount = computed(() => {
    const stripped = content.value
      .replace(/\[此处配图[：:][^\]]*\]/g, '')
      .replace(/\[此处配图\]/g, '')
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

  /** Display title for the current article: explicit meta title wins, else
   *  the first `# heading` in the content. */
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

  function setContent(value: string): void {
    content.value = value
  }

  function setMeta(patch: Partial<ArticleMeta>): void {
    if (current.value) {
      current.value.meta = { ...current.value.meta, ...patch }
      current.value.updatedAt = Date.now()
      schedulePersist()
    }
  }

  async function generateForMarker(index: number, prompt: string, settings: Settings): Promise<void> {
    if (!current.value) return
    const id = current.value.id
    markerStatus.value = { ...markerStatus.value, [index]: 'loading' }
    const err = { ...markerError.value }
    delete err[index]
    markerError.value = err
    try {
      const result = await generateImage(settings, { prompt, size: settings.imageSize })
      if (articles.value[id] !== current.value) return // user switched away
      markerImages.value = { ...markerImages.value, [index]: result.dataUrl }
      markerStatus.value = { ...markerStatus.value, [index]: 'idle' }
    } catch (e) {
      if (articles.value[id] !== current.value) return
      markerStatus.value = { ...markerStatus.value, [index]: 'error' }
      markerError.value = { ...markerError.value, [index]: e instanceof Error ? e.message : String(e) }
    }
  }

  function clearMarker(index: number): void {
    const imgs = { ...markerImages.value }
    delete imgs[index]
    markerImages.value = imgs
    const st = { ...markerStatus.value }
    delete st[index]
    markerStatus.value = st
    const er = { ...markerError.value }
    delete er[index]
    markerError.value = er
  }

  function exportMarkerImages(): Map<number, string> {
    return new Map(Object.entries(markerImages.value).map(([k, v]) => [Number(k), v]))
  }

  function createArticle(): void {
    const a = blankArticle()
    articles.value = { ...articles.value, [a.id]: a }
    currentId.value = a.id
    void persist()
  }

  /** Import a Markdown file as a new article (becomes the current one),
   *  mirroring createArticle but seeded with the file's text. Title is derived
   *  from the first `# heading` (or left empty so deriveTitle falls back at
   *  render time). */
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
    markerImages,
    markerStatus,
    markerError,
    wordCount,
    articleList,
    title,
    init,
    setContent,
    setMeta,
    generateForMarker,
    clearMarker,
    exportMarkerImages,
    createArticle,
    importArticle,
    switchArticle,
    deleteArticle,
  }
})
