/** Shared image-marker helpers for AI + local markdown images. */

/** `[AI配图](prompt)` — prompt may be empty. */
export const AI_MARKER_RE = /\[AI配图\]\(([^)]*)\)/g

/** Legacy markers kept for one-shot migration. */
export const LEGACY_MARKER_RE = /\[此处配图(?:[：:]([^\]]*))?\]/g

/** All AI markers in document order (new + legacy), for index sync with preview. */
export const ANY_AI_MARKER_RE = /\[AI配图\]\(([^)]*)\)|\[此处配图(?:[：:]([^\]]*))?\]/g

/** Standard markdown images: `![alt](src)`. */
export const MD_IMAGE_RE = /!\[([^\]]*)\]\(([^)]+)\)/g

export function countAiMarkers(text: string): number {
  return [...text.matchAll(AI_MARKER_RE)].length
}

/** Full marker strings in document order (used to remap images when text edits). */
export function listAiMarkerKeys(text: string): string[] {
  return [...text.matchAll(ANY_AI_MARKER_RE)].map((m) => m[0])
}

/**
 * Remap per-marker records after content edits: keep values for markers that
 * still exist (matched by identical source text, first-unused), drop the rest.
 */
export function remapAiRecords<T>(
  oldContent: string,
  newContent: string,
  oldMap: Record<number, T>,
): Record<number, T> {
  const oldKeys = listAiMarkerKeys(oldContent)
  const newKeys = listAiMarkerKeys(newContent)

  // Fast path: marker list unchanged — only drop orphan indices if any.
  if (oldKeys.length === newKeys.length && oldKeys.every((k, i) => k === newKeys[i])) {
    let orphan = false
    for (const k of Object.keys(oldMap)) {
      if (Number(k) >= newKeys.length) {
        orphan = true
        break
      }
    }
    if (!orphan) return oldMap
    const pruned: Record<number, T> = {}
    for (const [k, v] of Object.entries(oldMap)) {
      const i = Number(k)
      if (i >= 0 && i < newKeys.length) pruned[i] = v
    }
    return pruned
  }

  const next: Record<number, T> = {}
  const usedOld = new Set<number>()

  for (let ni = 0; ni < newKeys.length; ni++) {
    let found = -1
    for (let oi = 0; oi < oldKeys.length; oi++) {
      if (usedOld.has(oi)) continue
      if (oldKeys[oi] === newKeys[ni]) {
        found = oi
        break
      }
    }
    if (found < 0) continue
    usedOld.add(found)
    if (Object.prototype.hasOwnProperty.call(oldMap, found)) {
      next[ni] = oldMap[found]
    }
  }
  return next
}

export function listAssetRefs(text: string): string[] {
  return [...text.matchAll(MD_IMAGE_RE)].map((m) => m[2].trim()).filter(Boolean)
}

export function extFromDataUrl(dataUrl: string): string {
  const m = /^data:(image\/[a-zA-Z0-9.+-]+)/i.exec(dataUrl)
  if (!m) return 'jpg'
  const sub = m[1].toLowerCase()
  if (sub.includes('png')) return 'png'
  if (sub.includes('webp')) return 'webp'
  if (sub.includes('gif')) return 'gif'
  if (sub.includes('bmp')) return 'bmp'
  return 'jpg'
}

/** Keep display-name base short and filesystem-safe (max `maxLen` chars). */
export function sanitizeAssetBaseName(raw: string, maxLen = 20): string {
  let s = (raw ?? '').trim()
  s = s.replace(/\.(jpe?g|png|gif|webp|bmp)$/i, '')
  // Drop path separators / reserved chars / whitespace.
  s = s.replace(/[\\/:*?"<>|\s]+/g, '')
  // Keep CJK, letters, digits, underscore, hyphen.
  s = s.replace(/[^\u4e00-\u9fffA-Za-z0-9_-]+/g, '')
  if (!s) s = 'img'
  if (s.length > maxLen) s = s.slice(0, maxLen)
  return s
}

/** Pick an unused `base.ext` / `base2.ext` / … among `used`. */
export function uniqueAssetFileName(base: string, ext: string, used: Set<string>): string {
  const safeExt = ext.replace(/^\./, '') || 'jpg'
  let name = `${base}.${safeExt}`
  if (!used.has(name)) return name
  let n = 2
  while (used.has(`${base}${n}.${safeExt}`)) n += 1
  return `${base}${n}.${safeExt}`
}

export function collectUsedAssetNames(
  content: string,
  assets: Record<string, string>,
): Set<string> {
  return new Set<string>([...Object.keys(assets), ...listAssetRefs(content)])
}

/** @deprecated Prefer sanitizeAssetBaseName + uniqueAssetFileName. */
export function nextAssetFileName(
  content: string,
  assets: Record<string, string>,
  ext: string,
): string {
  return uniqueAssetFileName('img', ext, collectUsedAssetNames(content, assets))
}

/** Local markdown image src we hydrate from `assets` (not remote URL). */
export function isLocalAssetName(src: string): boolean {
  const s = src.trim()
  if (!s || /^https?:\/\//i.test(s) || s.startsWith('data:') || s.includes('/')) return false
  return /^[^\\/:*?"<>|]+\.(jpe?g|png|gif|webp|bmp)$/i.test(s)
}
