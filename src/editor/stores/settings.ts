import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { storageGet, storageSet } from '@/editor/lib/storage'

const STORAGE_KEY = 'autogzh:settings'

export interface Settings {
  themeId: string
  /** Pollinations image model: flux / turbo / gptimage / kontext / seedream / nanobanana */
  pollModel: string
  imageSize: string
  pollNologo: boolean
  pollEnhance: boolean
  /** Optional free Pollinations API key (https://enter.pollinations.ai). Bypasses Cloudflare Turnstile. */
  pollApiKey: string
}

const DEFAULTS: Settings = {
  themeId: 'default',
  pollModel: 'flux',
  imageSize: '1024x1024',
  pollNologo: true,
  pollEnhance: false,
  pollApiKey: '',
}

async function loadSettings(): Promise<Settings> {
  try {
    const data = await storageGet<Settings>(STORAGE_KEY)
    if (data && typeof data === 'object') {
      return { ...DEFAULTS, ...data }
    }
  } catch (err) {
    console.warn('[autogzh] load settings failed:', err)
  }
  return { ...DEFAULTS }
}

async function saveSettings(s: Settings): Promise<void> {
  try {
    await storageSet(STORAGE_KEY, s)
  } catch (err) {
    console.warn('[autogzh] save settings failed:', err)
  }
}

export const useSettingsStore = defineStore('settings', () => {
  const themeId = ref(DEFAULTS.themeId)
  const pollModel = ref(DEFAULTS.pollModel)
  const imageSize = ref(DEFAULTS.imageSize)
  const pollNologo = ref(DEFAULTS.pollNologo)
  const pollEnhance = ref(DEFAULTS.pollEnhance)
  const pollApiKey = ref(DEFAULTS.pollApiKey)
  const loaded = ref(false)

  function apply(s: Settings): void {
    themeId.value = s.themeId
    pollModel.value = s.pollModel
    imageSize.value = s.imageSize
    pollNologo.value = s.pollNologo
    pollEnhance.value = s.pollEnhance
    pollApiKey.value = s.pollApiKey
  }

  function snapshot(): Settings {
    return {
      themeId: themeId.value,
      pollModel: pollModel.value,
      imageSize: imageSize.value,
      pollNologo: pollNologo.value,
      pollEnhance: pollEnhance.value,
      pollApiKey: pollApiKey.value,
    }
  }

  async function load(): Promise<void> {
    const s = await loadSettings()
    apply(s)
    loaded.value = true
  }

  function startAutoSave(): void {
    watch(
      [themeId, pollModel, imageSize, pollNologo, pollEnhance, pollApiKey],
      () => {
        if (loaded.value) saveSettings(snapshot())
      },
      { deep: true },
    )
  }

  return {
    themeId,
    pollModel,
    imageSize,
    pollNologo,
    pollEnhance,
    pollApiKey,
    loaded,
    load,
    startAutoSave,
    snapshot,
    apply,
  }
})
