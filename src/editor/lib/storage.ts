// Storage helper: uses chrome.storage.local when running inside the extension,
// and falls back to window.localStorage when not (e.g. opening the editor page
// from a dev server). The fallback keeps dev/test working; production runs
// inside the extension.

function hasChromeStorage(): boolean {
  return typeof chrome !== 'undefined' && !!chrome.storage?.local
}

export async function storageGet<T>(key: string): Promise<T | undefined> {
  if (hasChromeStorage()) {
    const data = await chrome.storage.local.get(key)
    return data[key] as T | undefined
  }
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : undefined
  } catch {
    return undefined
  }
}

export async function storageSet(key: string, value: unknown): Promise<void> {
  if (hasChromeStorage()) {
    await chrome.storage.local.set({ [key]: value })
    return
  }
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (err) {
    console.warn('[autogzh] storageSet fallback failed:', err)
  }
}

export async function storageGetMulti<T>(keys: string[]): Promise<Record<string, T>> {
  if (hasChromeStorage()) {
    const data = await chrome.storage.local.get(keys)
    return data as Record<string, T>
  }
  const out: Record<string, T> = {}
  for (const k of keys) {
    const v = await storageGet<T>(k)
    if (v !== undefined) out[k] = v
  }
  return out
}
