import MarkdownIt from 'markdown-it'
import { isLocalAssetName } from './image-markers'

// AI: [AI配图](prompt) — also accept legacy [此处配图] / [此处配图：prompt]
const AI_BLOCK_RE = /^\[AI配图\]\(([^)]*)\)$|^\[此处配图(?:[：:]([^\]]*))?\]$/

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function aiMarkerHtml(prompt: string, inline = false): string {
  const enc = encodeURIComponent(prompt)
  const label = prompt ? `AI 配图：${escapeHtml(prompt)}` : '点击生成 AI 配图'
  const cls = inline ? 'gzh-img-marker gzh-img-marker--inline' : 'gzh-img-marker'
  const tag = inline ? 'span' : 'div'
  return `<${tag} class="${cls}" data-kind="ai" data-prompt="${enc}" contenteditable="false"><span class="gzh-img-marker__icon">🖼️</span><span class="gzh-img-marker__text">${label}</span></${tag}>`
}

/** Match AI marker starting at `pos`; runs before markdown-it's link rule. */
function matchAiInline(
  src: string,
  pos: number,
  max: number,
): { end: number; prompt: string } | null {
  if (src.startsWith('[AI配图](', pos)) {
    const start = pos + '[AI配图]('.length
    let i = start
    while (i < max && src.charCodeAt(i) !== 0x29 /* ) */) i += 1
    if (i >= max) return null
    return { end: i + 1, prompt: src.slice(start, i).trim() }
  }
  if (src.startsWith('[此处配图', pos)) {
    const slice = src.slice(pos, max)
    const m = /^\[此处配图(?:[：:]([^\]]*))?\]/.exec(slice)
    if (!m) return null
    return { end: pos + m[0].length, prompt: (m[1] ?? '').trim() }
  }
  return null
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

  const defaultFence = md.renderer.rules.fence
  md.renderer.rules.fence = (tokens, idx, options, env, self) => {
    const token = tokens[idx]
    const lang = (token.info || '').trim().split(/\s+/g)[0]?.toLowerCase() ?? ''
    if (lang === 'mermaid') {
      const code = token.content.replace(/\n$/, '')
      return `<div class="gzh-mermaid" data-source="${encodeURIComponent(code)}"></div>\n`
    }
    return defaultFence
      ? defaultFence(tokens, idx, options, env, self)
      : self.renderToken(tokens, idx, options)
  }

  // Resolve local `![](1.jpg)` to a placeholder img that Preview/Export hydrate.
  const defaultImage = md.renderer.rules.image
  md.renderer.rules.image = (tokens, idx, options, env, self) => {
    const token = tokens[idx]
    const src = token.attrGet('src') ?? ''
    const alt = token.content || token.attrGet('alt') || ''
    if (isLocalAssetName(src)) {
      return `<img class="gzh-local-img" data-asset="${escapeHtml(src)}" alt="${escapeHtml(alt)}" />`
    }
    return defaultImage
      ? defaultImage(tokens, idx, options, env, self)
      : self.renderToken(tokens, idx, options)
  }

  // Block-level AI marker on its own line.
  md.block.ruler.before(
    'paragraph',
    'gzh_ai_marker',
    (state, startLine, _endLine, silent) => {
      const pos = state.bMarks[startLine] + state.tShift[startLine]
      const max = state.eMarks[startLine]
      const line = state.src.slice(pos, max).trim()
      const m = AI_BLOCK_RE.exec(line)
      if (!m) return false
      if (silent) return true
      const token = state.push('gzh_ai_marker', 'div', 0)
      token.block = true
      token.meta = { prompt: (m[1] ?? m[2] ?? '').trim() }
      token.map = [startLine, startLine + 1]
      token.markup = ''
      token.children = []
      state.line = startLine + 1
      return true
    },
    { alt: [] },
  )

  md.renderer.rules.gzh_ai_marker = (tokens, idx) => {
    const prompt = (tokens[idx].meta?.prompt ?? '') as string
    return aiMarkerHtml(prompt, false)
  }

  // Inline AI marker MUST run before `link`, otherwise `[AI配图](x)` becomes <a>.
  md.inline.ruler.before('link', 'gzh_ai_marker_inline', (state, silent) => {
    if (state.src.charCodeAt(state.pos) !== 0x5b /* [ */) return false
    const hit = matchAiInline(state.src, state.pos, state.posMax)
    if (!hit) return false
    if (!silent) {
      const token = state.push('gzh_ai_marker_inline', 'span', 0)
      token.meta = { prompt: hit.prompt }
      token.content = hit.prompt
    }
    state.pos = hit.end
    return true
  })

  md.renderer.rules.gzh_ai_marker_inline = (tokens, idx) => {
    const prompt = (tokens[idx].meta?.prompt ?? '') as string
    return aiMarkerHtml(prompt, true)
  }

  return md
}

const md = createRenderer()

export function renderMarkdown(src: string): RenderResult {
  const html = md.render(src)
  return { html }
}
