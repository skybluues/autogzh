/// <reference types="chrome" />

import type { MessageType, PublishPayload, PublishStatus } from '@/shared/messages'
import {
  extractToken,
  findAuthorInput,
  findBodyEditor,
  findCoverArea,
  findCoverCropConfirm,
  findCoverDropArea,
  findCoverFileInput,
  findDigestInput,
  findNewArticleEntry,
  findPublishButton,
  findTitleInput,
  isOnEditorPage,
  newArticleUrl,
} from './selectors'

function report(status: PublishStatus): void {
  const msg: MessageType = { type: 'publish-status', payload: status }
  chrome.runtime.sendMessage(msg).catch(() => {})
}

function waitFor<T>(fn: () => T | null, timeoutMs = 30000, intervalMs = 500): Promise<T> {
  return new Promise((resolve, reject) => {
    const start = Date.now()
    const tick = () => {
      const v = fn()
      if (v) return resolve(v)
      if (Date.now() - start > timeoutMs) {
        return reject(new Error('等待元素超时'))
      }
      setTimeout(tick, intervalMs)
    }
    tick()
  })
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

function setNativeValue(el: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement
  const setter = Object.getOwnPropertyDescriptor(proto.prototype, 'value')?.set
  setter?.call(el, value)
  el.dispatchEvent(new Event('input', { bubbles: true }))
  el.dispatchEvent(new Event('change', { bubbles: true }))
}

/** Inject plain text into a contenteditable by dispatching a paste event with
 *  text/plain — the most reliable way to make ProseMirror-style editors
 *  ingest text (they intercept paste and update their internal model). */
function pasteTextInto(el: HTMLElement, text: string): boolean {
  try {
    el.focus()
    const sel = window.getSelection()
    if (sel) {
      const range = document.createRange()
      range.selectNodeContents(el)
      sel.removeAllRanges()
      sel.addRange(range)
    }
    const dt = new DataTransfer()
    dt.setData('text/plain', text)
    const ev = new ClipboardEvent('paste', {
      clipboardData: dt,
      bubbles: true,
      cancelable: true,
    })
    el.dispatchEvent(ev)
    return true
  } catch {
    return false
  }
}

async function fillTitle(title: string): Promise<void> {
  report({ stage: 'filling-title' })
  const el = await waitFor<HTMLElement>(findTitleInput)
  if (!el) throw new Error('找不到标题输入框')
  const value = (title ?? '').trim()
  if (!value) return
  el.focus()

  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    setNativeValue(el, value)
    return
  }

  // ProseMirror-style contenteditable: paste plain text first.
  pasteTextInto(el, value)
  await sleep(60)
  if ((el.textContent ?? '').trim() === value) return

  // Fallback: execCommand insertText on the current selection.
  try {
    const sel = window.getSelection()
    if (sel) {
      const range = document.createRange()
      range.selectNodeContents(el)
      sel.removeAllRanges()
      sel.addRange(range)
    }
    document.execCommand('insertText', false, value)
    await sleep(30)
    if ((el.textContent ?? '').trim() === value) return
  } catch {
    // ignore — try last resort
  }

  // Last resort: set textContent + events.
  el.textContent = value
  el.dispatchEvent(new InputEvent('input', { bubbles: true, data: value }))
  el.dispatchEvent(new Event('change', { bubbles: true }))
}

function plainTextFromHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Inject rich HTML into a contenteditable by dispatching a paste event with
 *  text/html in the clipboardData — the most reliable way to make modern
 *  editors (ProseMirror/Slate-style) ingest formatted content. */
function pasteHtmlInto(el: HTMLElement, html: string): boolean {
  try {
    el.focus()
    const sel = window.getSelection()
    if (sel) {
      const range = document.createRange()
      range.selectNodeContents(el)
      sel.removeAllRanges()
      sel.addRange(range)
    }
    const dt = new DataTransfer()
    dt.setData('text/html', html)
    dt.setData('text/plain', plainTextFromHtml(html))
    const ev = new ClipboardEvent('paste', {
      clipboardData: dt,
      bubbles: true,
      cancelable: true,
    })
    el.dispatchEvent(ev)
    return true
  } catch {
    return false
  }
}

async function fillBody(html: string): Promise<void> {
  report({ stage: 'filling-body' })
  const editor = await waitFor(findBodyEditor)
  if (editor.kind === 'iframe') {
    const iframe = editor.el as HTMLIFrameElement
    const doc = iframe.contentDocument
    if (!doc) throw new Error('无法访问正文编辑器 iframe')
    doc.body.innerHTML = html
    doc.body.dispatchEvent(new Event('input', { bubbles: true }))
    // UEditor keeps an internal model; fire its content change event.
    try {
      doc.body.dispatchEvent(new Event('contentchange', { bubbles: true }))
    } catch {
      // ignore
    }
    return
  }

  const el = editor.el as HTMLElement
  el.focus()
  const before = el.innerHTML

  // 1. Prefer a paste event with text/html — modern editors handle this.
  pasteHtmlInto(el, html)
  await sleep(50)
  if (el.innerHTML !== before && el.innerHTML.length > 0) return

  // 2. Fallback: execCommand insertHTML on the current selection.
  try {
    document.execCommand('selectAll', false)
    document.execCommand('insertHTML', false, html)
    await sleep(50)
    if (el.innerHTML !== before) return
  } catch {
    // ignore
  }

  // 3. Last resort: set innerHTML directly and nudge the editor.
  el.innerHTML = html
  el.dispatchEvent(new InputEvent('input', { bubbles: true, data: html }))
}

async function fillMeta(author: string, digest: string): Promise<void> {
  report({ stage: 'filling-meta' })
  const authorEl = findAuthorInput() as HTMLInputElement | null
  if (authorEl && author) setNativeValue(authorEl, author)
  const digestEl = findDigestInput() as HTMLTextAreaElement | HTMLInputElement | null
  if (digestEl && digest) setNativeValue(digestEl, digest)
}

/** Convert a dataURL to a File. */
async function dataUrlToFile(dataUrl: string, filename: string): Promise<File> {
  const res = await fetch(dataUrl)
  const blob = await res.blob()
  const type = blob.type || 'image/png'
  return new File([blob], filename, { type })
}

/** Drop a File onto a cover target by dispatching drag-and-drop events
 *  (WebUploader-based covers respond to drop). */
function dropFileOnto(target: HTMLElement, file: File): boolean {
  try {
    const dt = new DataTransfer()
    dt.items.add(file)
    target.dispatchEvent(
      new DragEvent('dragenter', { dataTransfer: dt, bubbles: true, cancelable: true }),
    )
    target.dispatchEvent(
      new DragEvent('dragover', { dataTransfer: dt, bubbles: true, cancelable: true }),
    )
    target.dispatchEvent(
      new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }),
    )
    return true
  } catch {
    return false
  }
}

/** Set the cover by uploading the provided image. Best-effort: tries
 *  drag-and-drop first (WebUploader covers respond to drop), then falls back
 *  to assigning the hidden file input's files. After the image is dropped /
 *  picked, the "编辑封面" crop modal opens — we wait for its "确认" button
 *  and click it automatically. Never throws. */
async function uploadCover(coverDataUrl: string | undefined): Promise<void> {
  if (!coverDataUrl) return
  report({ stage: 'uploading-cover' })

  const coverArea = await waitFor(findCoverArea, 8000).catch(() => null)
  if (!coverArea) return

  let file: File
  try {
    file = await dataUrlToFile(coverDataUrl, 'cover.png')
  } catch {
    return
  }

  // 1. Drag-and-drop onto the cover drop area.
  const dropArea = findCoverDropArea()
  if (dropArea) {
    try {
      dropFileOnto(dropArea, file)
      await confirmCoverCrop()
      await sleep(500)
      if (hasCoverImage()) return
    } catch {
      // ignore — try input fallback
    }
  }

  // 2. Fallback: assign the hidden file input's files via DataTransfer.
  const input = findCoverFileInput()
  if (input) {
    try {
      const dt = new DataTransfer()
      dt.items.add(file)
      input.files = dt.files
      input.dispatchEvent(new Event('change', { bubbles: true }))
      await confirmCoverCrop()
      await sleep(500)
      if (hasCoverImage()) return
    } catch {
      // ignore
    }
  }
}

function hasCoverImage(): boolean {
  return !!document.querySelector(
    '.setting-group__cover_primary img, .appmsg_cover__hd img, .js_appmsg_cover img, .weui-desktop-img-picker__thumb img',
  )
}

/** Wait for the "编辑封面" crop modal's confirm button to appear, then click
 *  it. Best-effort — never throws. */
async function confirmCoverCrop(): Promise<void> {
  try {
    const btn = await waitFor(findCoverCropConfirm, 10000).catch(() => null)
    if (btn) {
      btn.click()
      await sleep(800)
    }
  } catch {
    // ignore
  }
}

async function highlightPublish(): Promise<void> {
  report({
    stage: 'ready-to-publish',
    message: '已填入标题、正文、作者、摘要，并尝试用文章第一张图设置封面。请确认后点击"发布"。',
  })
  // Best-effort highlight; don't block on it.
  const btn = findPublishButton()
  if (btn) {
    btn.style.outline = '3px solid #07c160'
    btn.style.outlineOffset = '2px'
    btn.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
}

async function navigateToNewArticle(): Promise<void> {
  report({ stage: 'navigating' })
  const entry = findNewArticleEntry()
  if (entry) {
    ;(entry as HTMLElement).click()
    return
  }
  // Fallback 1: jump straight to the new-article editor URL using the session token.
  const token = extractToken()
  if (token) {
    location.href = newArticleUrl(token)
    return
  }
  // Fallback 2: ask the user to open a new 图文 manually; the content script
  // will pick up the payload on the editor page via the URL-change watcher.
  throw new Error(
    '未找到"新建图文"入口且无法读取 token。请在公众号后台手动新建一篇图文，插件会自动填入内容。',
  )
}

async function runPublish(payload: PublishPayload): Promise<void> {
  try {
    if (!isOnEditorPage()) {
      await navigateToNewArticle()
      report({ stage: 'waiting-editor' })
      // Wait for the editor to appear after navigation.
      await waitFor(
        () => (isOnEditorPage() ? findTitleInput() : null),
        30000,
      )
    }

    await sleep(800) // let the editor settle
    await fillTitle(payload.title)
    await fillBody(payload.html)
    await fillMeta(payload.author, payload.digest)
    try {
      await uploadCover(payload.coverDataUrl)
    } catch {
      // best-effort — never block publishing
    }
    await highlightPublish()
  } catch (e) {
    report({
      stage: 'error',
      message: e instanceof Error ? e.message : String(e),
    })
  }
}

// On injection, ask the background whether there is a pending publish.
chrome.runtime.sendMessage({ type: 'mp-ready' } satisfies MessageType, (resp) => {
  if (chrome.runtime.lastError || !resp || resp.type !== 'fill-article' || !resp.payload) return
  void runPublish(resp.payload as PublishPayload)
})

// Also handle SPA navigations: if the content script is long-lived and the
// user navigates to the editor later, retry obtaining the payload.
let lastUrl = location.href
setInterval(() => {
  if (location.href !== lastUrl) {
    lastUrl = location.href
    if (isOnEditorPage()) {
      chrome.runtime.sendMessage({ type: 'mp-ready' } satisfies MessageType, (resp) => {
        if (chrome.runtime.lastError || !resp || resp.type !== 'fill-article' || !resp.payload) return
        void runPublish(resp.payload as PublishPayload)
      })
    }
  }
}, 1500)
