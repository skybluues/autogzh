import MarkdownIt from 'markdown-it'

// Image marker: [此处配图] or [此处配图：prompt] / [此处配图:prompt]
const MARKER_RE = /^\[此处配图(?:[：:]([^\]]*))?\]$/
const MARKER_INLINE_RE = /\[此处配图(?:[：:]([^\]]*))?\]/g

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function markerHtml(prompt: string): string {
  const enc = encodeURIComponent(prompt)
  const label = prompt ? `配图：${escapeHtml(prompt)}` : '点击生成配图'
  return `<div class="gzh-img-marker" data-prompt="${enc}" contenteditable="false"><span class="gzh-img-marker__icon">🖼️</span><span class="gzh-img-marker__text">${label}</span></div>`
}

export interface RenderResult {
  html: string
}

export function createRenderer(): MarkdownIt {
  const md = new MarkdownIt({
    html: false,
    breaks: true,
    linkify: true,
    typographer: false,
  })

  // Block-level marker on its own line.
  md.block.ruler.before(
    'paragraph',
    'gzh_img_marker',
    (state, startLine, _endLine, silent) => {
      const pos = state.bMarks[startLine] + state.tShift[startLine]
      const max = state.eMarks[startLine]
      const line = state.src.slice(pos, max).trim()
      const m = MARKER_RE.exec(line)
      if (!m) return false
      if (silent) return true
      const token = state.push('gzh_img_marker', 'div', 0)
      token.block = true
      token.meta = { prompt: (m[1] ?? '').trim() }
      token.map = [startLine, startLine + 1]
      token.markup = ''
      token.children = []
      state.line = startLine + 1
      return true
    },
    { alt: [] },
  )

  md.renderer.rules.gzh_img_marker = (tokens, idx) => {
    const prompt = (tokens[idx].meta?.prompt ?? '') as string
    return markerHtml(prompt)
  }

  return md
}

const md = createRenderer()

export function renderMarkdown(src: string): RenderResult {
  // Inline markers inside paragraphs: post-process the paragraph text via
  // a core replacement on the source is risky (code blocks). Instead, patch
  // inline tokens by adding an inline rule.
  const html = md.render(src)
  return { html }
}

// Inline marker rule — registered separately so it can replace markers that
// appear mid-paragraph.
md.core.ruler.before('inline', 'gzh_inline_marker_hint', () => {
  // no-op placeholder for future inline handling
  return true
})

// Simple inline replacement for markers that appear inside a paragraph:
// we override the text token renderer to convert markers to HTML spans.
const defaultTextRender = md.renderer.rules.text
md.renderer.rules.text = (tokens, idx, options, env, self) => {
  const raw = tokens[idx].content
  if (!MARKER_INLINE_RE.test(raw)) {
    return defaultTextRender
      ? defaultTextRender(tokens, idx, options, env, self)
      : md.utils.escapeHtml(raw)
  }
  MARKER_INLINE_RE.lastIndex = 0
  let out = ''
  let last = 0
  let m: RegExpExecArray | null
  while ((m = MARKER_INLINE_RE.exec(raw)) !== null) {
    out += md.utils.escapeHtml(raw.slice(last, m.index))
    const prompt = (m[1] ?? '').trim()
    out += `<span class="gzh-img-marker gzh-img-marker--inline" data-prompt="${encodeURIComponent(prompt)}" contenteditable="false"><span class="gzh-img-marker__icon">🖼️</span><span class="gzh-img-marker__text">${prompt ? escapeHtml(prompt) : '点击生成配图'}</span></span>`
    last = m.index + m[0].length
  }
  out += md.utils.escapeHtml(raw.slice(last))
  return out
}
