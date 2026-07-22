import { renderMarkdown } from './render'
import { applyInlineStyles, type Theme } from './theme'
import { sanitizeHtml } from './sanitize'
import { renderMermaidPng } from './mermaid'

export interface ExportOptions {
  theme: Theme
  /** AI marker index → dataURL. */
  aiImages?: Map<number, string>
  /** Local filename → dataURL. */
  assets?: Record<string, string>
}

/**
 * Produce paste-ready HTML for the 公众号 editor:
 * render Markdown → resolve AI markers & local assets → Mermaid to PNG
 * → theme inline styles → sanitize → wrap in section.
 */
export async function exportHtml(markdown: string, opts: ExportOptions): Promise<string> {
  const { html } = renderMarkdown(markdown)
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const root = doc.body

  const markers = Array.from(root.querySelectorAll<HTMLElement>('.gzh-img-marker'))
  markers.forEach((el, idx) => {
    const dataUrl = opts.aiImages?.get(idx)
    if (dataUrl) {
      const img = doc.createElement('img')
      img.setAttribute('src', dataUrl)
      img.setAttribute('alt', 'AI 配图')
      el.replaceWith(img)
    } else {
      el.remove()
    }
  })

  root.querySelectorAll<HTMLImageElement>('img.gzh-local-img, img[data-asset]').forEach((img) => {
    const name = img.getAttribute('data-asset') ?? ''
    const dataUrl = name ? opts.assets?.[name] : undefined
    if (dataUrl) {
      img.setAttribute('src', dataUrl)
      img.removeAttribute('data-asset')
      img.classList.remove('gzh-local-img')
    } else {
      img.remove()
    }
  })

  const diagrams = Array.from(root.querySelectorAll<HTMLElement>('.gzh-mermaid'))
  for (const el of diagrams) {
    const raw = el.getAttribute('data-source') ?? ''
    const code = raw ? decodeURIComponent(raw) : (el.textContent ?? '')
    try {
      const dataUrl = await renderMermaidPng(code)
      const img = doc.createElement('img')
      img.setAttribute('src', dataUrl)
      img.setAttribute('alt', 'Mermaid 图')
      el.replaceWith(img)
    } catch {
      const p = doc.createElement('p')
      p.textContent = '[Mermaid 渲染失败，请检查语法]'
      el.replaceWith(p)
    }
  }

  applyInlineStyles(root, opts.theme)
  const inner = sanitizeHtml(root.innerHTML)

  return `<section id="js_content" data-theme="${opts.theme.id}">${inner}</section>`
}
