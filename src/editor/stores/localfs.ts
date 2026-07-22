import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  clearStoredHandle,
  loadAllHandles,
  loadStoredHandle,
  pickDirectory,
  saveArticle,
  storeHandle,
  verifyPermission,
} from '@/editor/lib/localfs'
import { storageGet, storageSet } from '@/editor/lib/storage'
import { useArticleStore } from '@/editor/stores/article'

const PREFS_KEY = 'autogzh:localfs-prefs'

interface ArticleFsPrefs {
  autoSave: boolean
}
type PrefsMap = Record<string, ArticleFsPrefs>

async function loadPrefs(): Promise<PrefsMap> {
  try {
    const v = await storageGet<PrefsMap>(PREFS_KEY)
    if (v && typeof v === 'object') return v
  } catch {
    // ignore
  }
  return {}
}

async function savePrefs(prefs: PrefsMap): Promise<void> {
  try {
    await storageSet(PREFS_KEY, prefs)
  } catch {
    // ignore
  }
}

export type SaveState = 'idle' | 'saving' | 'error'

export const useLocalFsStore = defineStore('localfs', () => {
  const article = useArticleStore()

  const handles = ref<Record<string, FileSystemDirectoryHandle>>({})
  const prefs = ref<PrefsMap>({})
  const saveState = ref<SaveState>('idle')
  const lastError = ref<string | null>(null)
  const lastSavedAt = ref<number | null>(null)
  const prefsLoaded = ref(false)

  const currentId = computed(() => article.currentId)

  const dirHandle = computed<FileSystemDirectoryHandle | null>(
    () => handles.value[currentId.value] ?? null,
  )
  const dirName = computed<string | null>(() => dirHandle.value?.name ?? null)

  const currentPrefs = computed<ArticleFsPrefs>(() => {
    const p = prefs.value[currentId.value]
    return p ?? { autoSave: false }
  })

  const autoSave = computed<boolean>({
    get: () => currentPrefs.value.autoSave,
    set: (v) => {
      const id = currentId.value
      const next = { ...prefs.value, [id]: { ...currentPrefs.value, autoSave: v } }
      prefs.value = next
      if (prefsLoaded.value) void savePrefs(next)
    },
  })

  async function init(): Promise<void> {
    const [allHandles, p] = await Promise.all([loadAllHandles(), loadPrefs()])
    handles.value = allHandles
    prefs.value = p
    prefsLoaded.value = true
  }

  async function ensureCurrentHandleLoaded(): Promise<void> {
    const id = currentId.value
    if (!id || handles.value[id]) return
    const h = await loadStoredHandle(id)
    if (h) handles.value = { ...handles.value, [id]: h }
  }

  async function chooseDirectory(): Promise<boolean> {
    const id = currentId.value
    if (!id) return false
    const handle = await pickDirectory()
    if (!handle) return false
    handles.value = { ...handles.value, [id]: handle }
    await storeHandle(id, handle)
    return true
  }

  function detachDirectory(): void {
    const id = currentId.value
    if (!id) return
    const next = { ...handles.value }
    delete next[id]
    handles.value = next
    const nextPrefs = { ...prefs.value, [id]: { ...currentPrefs.value, autoSave: false } }
    prefs.value = nextPrefs
    void clearStoredHandle(id)
    void savePrefs(nextPrefs)
  }

  async function saveNow(): Promise<boolean> {
    const id = currentId.value
    if (!id) return false
    if (!handles.value[id]) {
      const ok = await chooseDirectory()
      if (!ok || !handles.value[id]) return false
    }
    const handle = handles.value[id]
    const granted = await verifyPermission(handle, true)
    if (!granted) {
      lastError.value = '未授予写入权限'
      saveState.value = 'error'
      return false
    }
    saveState.value = 'saving'
    lastError.value = null
    try {
      const result = await saveArticle(
        handle,
        article.title,
        article.content,
        article.assets,
        article.aiImages,
      )
      saveState.value = 'idle'
      lastSavedAt.value = Date.now()
      void result
      return true
    } catch (e) {
      saveState.value = 'error'
      lastError.value = e instanceof Error ? e.message : String(e)
      return false
    }
  }

  return {
    handles,
    prefs,
    saveState,
    lastError,
    lastSavedAt,
    dirHandle,
    dirName,
    autoSave,
    currentId,
    init,
    ensureCurrentHandleLoaded,
    chooseDirectory,
    detachDirectory,
    saveNow,
  }
})
