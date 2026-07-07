import { renderMarkdown } from './render'
import { applyInlineStyles, type Theme } from './theme'
import { sanitizeHtml } from './sanitize'

export interface ExportOptions {
  theme: Theme
  /** markerIndex -> image dataURL; markers without an entry are dropped. */
  markerImages?: Map<number, string>
}

/**
 * Produce paste-ready HTML for the 公众号 editor:
 * render Markdown → swap image markers for generated <img> → apply theme
 * inline styles → sanitize → wrap in <section id="js_content">.
 */
export function exportHtml(markdown: string, opts: ExportOptions): string {
  const { html } = renderMarkdown(markdown)
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const root = doc.body

  // Replace image markers in document order.
  const markers = Array.from(root.querySelectorAll<HTMLElement>('.gzh-img-marker'))
  markers.forEach((el, idx) => {
    const dataUrl = opts.markerImages?.get(idx)
    if (dataUrl) {
      const img = doc.createElement('img')
      img.setAttribute('src', dataUrl)
      img.setAttribute('alt', 'AI 配图')
      el.replaceWith(img)
    } else {
      el.remove()
    }
  })

  applyInlineStyles(root, opts.theme)
  const inner = sanitizeHtml(root.innerHTML)

  return `<section id="js_content" data-theme="${opts.theme.id}">${inner}</section>`
}
