// HTML sanitization for 公众号 compatibility.
// 公众号 editor strips <script>/<style>/<iframe> and class attributes,
// keeping inline `style` and a subset of tags/attributes. We mirror that
// here so what we render matches what survives pasting.

const ALLOWED_TAGS = new Set([
  'section', 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'span', 'strong', 'b', 'em', 'i', 'u', 's', 'del', 'br', 'hr',
  'ul', 'ol', 'li', 'blockquote', 'pre', 'code',
  'a', 'img', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
  'div', 'figure', 'figcaption', 'sub', 'sup',
])

const ALLOWED_ATTRS = new Set([
  'style', 'href', 'src', 'alt', 'title', 'colspan', 'rowspan',
  'data-prompt', 'contenteditable',
])

function cleanUrl(url: string): string {
  const trimmed = url.trim()
  if (/^javascript:/i.test(trimmed)) return ''
  if (/^data:image\//i.test(trimmed)) return trimmed
  if (/^(https?:|mailto:|tel:|\/|#)/i.test(trimmed)) return trimmed
  return trimmed
}

export function sanitizeHtml(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const root = doc.body

  const walk = (node: Node): Node[] => {
    const children = Array.from(node.childNodes)
    for (const child of children) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        const el = child as HTMLElement
        const tag = el.tagName.toLowerCase()
        if (!ALLOWED_TAGS.has(tag)) {
          // Unwrap: replace the element with its children.
          const parent = el.parentNode
          if (parent) {
            while (el.firstChild) parent.insertBefore(el.firstChild, el)
            parent.removeChild(el)
          }
          continue
        }
        // Scrub attributes.
        for (const attr of Array.from(el.attributes)) {
          const name = attr.name.toLowerCase()
          if (name.startsWith('on')) {
            el.removeAttribute(attr.name)
            continue
          }
          if (!ALLOWED_ATTRS.has(name)) {
            el.removeAttribute(attr.name)
            continue
          }
          if (name === 'href' || name === 'src') {
            const cleaned = cleanUrl(attr.value)
            if (!cleaned) el.removeAttribute(attr.name)
            else el.setAttribute(name, cleaned)
          }
        }
        walk(el)
      } else if (child.nodeType === Node.COMMENT_NODE) {
        child.parentNode?.removeChild(child)
      }
    }
    return []
  }

  walk(root)
  return root.innerHTML
}
