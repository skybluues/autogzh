// Local filesystem persistence via the File System Access API.
//
// The user picks a directory once with showDirectoryPicker(); the handle is
// persisted in IndexedDB so subsequent sessions can reuse it (after a one-time
// permission re-prompt). For an article titled "HelloWorld" we create a
// subfolder named "HelloWorld" and write both "HelloWorld.md" (with
// [此处配图] markers replaced by ![](1.jpg), ![](2.jpg), ...) and the image
// files inside that same subfolder.

const DB_NAME = 'autogzh-fs'
const STORE_NAME = 'handles'
const MARKER_RE = /\[此处配图(?:[：:]([^\]]*))?\]/g

export interface SaveResult {
  dirName: string
  mdPath: string
  imageCount: number
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function handleKey(articleId: string): string {
  return `article-dir:${articleId}`
}

export async function storeHandle(articleId: string, handle: FileSystemDirectoryHandle): Promise<void> {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).put(handle, handleKey(articleId))
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
  db.close()
}

export async function loadStoredHandle(articleId: string): Promise<FileSystemDirectoryHandle | null> {
  try {
    const db = await openDb()
    const handle = await new Promise<FileSystemDirectoryHandle | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const req = tx.objectStore(STORE_NAME).get(handleKey(articleId))
      req.onsuccess = () => resolve((req.result as FileSystemDirectoryHandle) ?? null)
      req.onerror = () => reject(req.error)
    })
    db.close()
    return handle
  } catch {
    return null
  }
}

export async function loadAllHandles(): Promise<Record<string, FileSystemDirectoryHandle>> {
  const out: Record<string, FileSystemDirectoryHandle> = {}
  try {
    const db = await openDb()
    const entries = await new Promise<[IDBValidKey, unknown][]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const req = tx.objectStore(STORE_NAME).getAllKeys()
      const req2 = tx.objectStore(STORE_NAME).getAll()
      Promise.all([
        new Promise<IDBValidKey[]>((res, rej) => {
          req.onsuccess = () => res(req.result)
          req.onerror = () => rej(req.error)
        }),
        new Promise<unknown[]>((res, rej) => {
          req2.onsuccess = () => res(req2.result)
          req2.onerror = () => rej(req2.error)
        }),
      ]).then(([keys, vals]) => resolve(keys.map((k, i) => [k, vals[i]])))
      tx.onerror = () => reject(tx.error)
    })
    db.close()
    for (const [k, v] of entries) {
      const key = String(k)
      if (key.startsWith('article-dir:')) {
        const id = key.slice('article-dir:'.length)
        out[id] = v as FileSystemDirectoryHandle
      }
    }
  } catch {
    // ignore
  }
  return out
}

export async function clearStoredHandle(articleId: string): Promise<void> {
  try {
    const db = await openDb()
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).delete(handleKey(articleId))
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
    })
    db.close()
  } catch {
    // ignore
  }
}

export async function pickDirectory(): Promise<FileSystemDirectoryHandle | null> {
  if (typeof showDirectoryPicker !== 'function') {
    throw new Error('当前浏览器不支持文件目录选择（File System Access API），请用 Chrome/Edge。')
  }
  const handle = await showDirectoryPicker({ mode: 'readwrite' })
  return handle ?? null
}

export async function verifyPermission(
  handle: FileSystemDirectoryHandle,
  readwrite = true,
): Promise<boolean> {
  const opts: FileSystemHandlePermissionDescriptor = readwrite ? { mode: 'readwrite' } : { mode: 'read' }
  if ((await handle.queryPermission(opts)) === 'granted') return true
  if ((await handle.requestPermission(opts)) === 'granted') return true
  return false
}

function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  return fetch(dataUrl).then((r) => r.blob())
}

async function writeFile(
  dir: FileSystemDirectoryHandle,
  name: string,
  blob: Blob,
): Promise<void> {
  const fileHandle = await dir.getFileHandle(name, { create: true })
  const writable = await fileHandle.createWritable()
  await writable.write(blob)
  await writable.close()
}

/** File-system-illegal characters stripped; whitespace → underscore. */
export function sanitizeName(name: string): string {
  const cleaned = (name ?? '')
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[_.]+|[_.]+$/g, '')
    .trim()
  return cleaned || 'untitled'
}

/** Derive an image file extension from a dataURL's mime type. */
function extFromDataUrl(dataUrl: string): string {
  const m = /^data:(image\/[a-zA-Z0-9.+-]+)/i.exec(dataUrl)
  if (!m) return 'jpg'
  const sub = m[1].toLowerCase()
  if (sub.includes('png')) return 'png'
  if (sub.includes('webp')) return 'webp'
  if (sub.includes('gif')) return 'gif'
  if (sub.includes('bmp')) return 'bmp'
  return 'jpg'
}

/** Build markdown with generated-image markers replaced by `![](<n>.<ext>)`,
 *  where `<n>` is the 1-based image index and the image files live alongside
 *  the .md (same folder). Returns the markdown plus the list of
 *  { index, fileName } for images that need to be written. */
export function buildLocalMarkdown(
  content: string,
  markerImages: Record<number, string>,
): {
  markdown: string
  images: Array<{ index: number; fileName: string }>
} {
  const images: Array<{ index: number; fileName: string }> = []
  let markerIdx = 0
  let imgNo = 0
  const markdown = content.replace(MARKER_RE, (full) => {
    const i = markerIdx++
    const dataUrl = markerImages[i]
    if (!dataUrl) return full
    imgNo += 1
    const ext = extFromDataUrl(dataUrl)
    const fileName = `${imgNo}.${ext}`
    images.push({ index: i, fileName })
    return `![AI配图](${fileName})`
  })
  return { markdown, images }
}

export async function saveArticle(
  dir: FileSystemDirectoryHandle,
  title: string,
  content: string,
  markerImages: Record<number, string>,
): Promise<SaveResult> {
  const safe = sanitizeName(title)
  // Per-article subfolder named after the title; the .md and images live
  // together inside it: <dir>/<safe>/<safe>.md, <dir>/<safe>/1.jpg, ...
  const subDir = await dir.getDirectoryHandle(safe, { create: true })

  const { markdown, images } = buildLocalMarkdown(content, markerImages)
  const mdBlob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' })
  const mdName = `${safe}.md`
  await writeFile(subDir, mdName, mdBlob)

  for (const { index, fileName } of images) {
    const dataUrl = markerImages[index]
    if (!dataUrl) continue
    const blob = await dataUrlToBlob(dataUrl)
    await writeFile(subDir, fileName, blob)
  }

  return { dirName: dir.name, mdPath: `${dir.name}/${safe}/${mdName}`, imageCount: images.length }
}
