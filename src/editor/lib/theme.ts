export interface Theme {
  id: string
  name: string
  /** Selector -> inline CSS declarations (no curly braces). */
  inline: Record<string, string>
}

/** Build a <style> string that scopes each rule under the theme container. */
export function buildPreviewCss(theme: Theme): string {
  const scope = `.preview-pane__paper[data-theme="${theme.id}"]`
  const rules = Object.entries(theme.inline).map(([selector, decl]) => {
    const parts = selector
      .split(',')
      .map((s) => s.trim())
      .map((s) => (s === '' ? scope : `${scope} ${s}`))
    return `${parts.join(',\n')} { ${decl} }`
  })
  return rules.join('\n')
}

const INLINE_STYLE_RE = /([^:;]+):\s*([^;]+)/g

/** Parse a declarations string into a property map. */
export function parseDeclarations(decl: string): Record<string, string> {
  const out: Record<string, string> = {}
  let m: RegExpExecArray | null
  INLINE_STYLE_RE.lastIndex = 0
  while ((m = INLINE_STYLE_RE.exec(decl)) !== null) {
    out[m[1].trim()] = m[2].trim()
  }
  return out
}

/**
 * Apply inline styles to a DOM root according to the theme's selector map.
 * Used to produce paste-ready HTML that survives the 公众号 editor's
 * class/style stripping (it keeps inline `style` attributes).
 */
export function applyInlineStyles(root: HTMLElement, theme: Theme): void {
  for (const [selector, decl] of Object.entries(theme.inline)) {
    const props = parseDeclarations(decl)
    let targets: HTMLElement[] = []
    for (const sel of selector.split(',').map((s) => s.trim()).filter(Boolean)) {
      targets = targets.concat(
        Array.from(root.querySelectorAll<HTMLElement>(sel)),
      )
    }
    for (const el of targets) {
      const existing = parseDeclarations(el.getAttribute('style') ?? '')
      const merged = { ...props, ...existing } // existing wins (e.g. marker styles)
      el.setAttribute(
        'style',
        Object.entries(merged)
          .map(([k, v]) => `${k}: ${v}`)
          .join('; '),
      )
    }
  }
}
