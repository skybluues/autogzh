type MermaidApi = typeof import('mermaid').default

let mermaidApi: MermaidApi | null = null
let loading: Promise<MermaidApi> | null = null
let renderSeq = 0

/** Font stack used for both measurement and painting — must include CJK. */
const MERMAID_FONT =
  '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", "Segoe UI", Helvetica, Arial, sans-serif'

const SHADOW_STYLES = `
  .wrap {
    all: initial;
    display: block;
    font-family: ${MERMAID_FONT};
    font-size: 16px;
    letter-spacing: normal;
    word-spacing: normal;
    line-height: normal;
    color: #1f2937;
    background: #ffffff;
    text-align: center;
  }
  .wrap svg {
    max-width: 100%;
    height: auto;
    display: inline-block;
    overflow: visible;
  }
  .wrap foreignObject {
    overflow: visible !important;
  }
  .wrap g.label > rect {
    fill: transparent !important;
    stroke: none !important;
    opacity: 0 !important;
  }
  .wrap .nodeLabel,
  .wrap foreignObject > div {
    letter-spacing: normal !important;
    word-spacing: normal !important;
    overflow: visible !important;
    line-height: 1.35 !important;
    max-width: none !important;
  }
  .error {
    all: initial;
    display: block;
    font-family: ${MERMAID_FONT};
    font-size: 13px;
    color: #991b1b;
    text-align: left;
  }
  .error code {
    display: block;
    margin-top: 8px;
    white-space: pre-wrap;
    font-size: 12px;
    color: #6b7280;
  }
`

async function getMermaid(): Promise<MermaidApi> {
  if (mermaidApi) return mermaidApi
  if (!loading) {
    loading = import('mermaid').then((mod) => {
      const api = mod.default
      api.initialize({
        startOnLoad: false,
        securityLevel: 'loose',
        // Don't leave Mermaid's built-in "Syntax error in text" SVG on
        // document.body when a diagram fails to parse.
        suppressErrorRendering: true,
        theme: 'default',
        fontFamily: MERMAID_FONT,
        themeVariables: {
          fontFamily: MERMAID_FONT,
          fontSize: '16px',
        },
        flowchart: {
          htmlLabels: true,
          padding: 16,
          nodeSpacing: 50,
          rankSpacing: 50,
          useMaxWidth: false,
        },
      })
      mermaidApi = api
      return api
    })
  }
  return loading
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('SVG 转图片失败'))
    img.src = src
  })
}

function waitFonts(): Promise<void> {
  if (document.fonts?.ready) {
    return document.fonts.ready.then(() => undefined).catch(() => undefined)
  }
  return Promise.resolve()
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()))
}

const FIT_TRANSFORM_RE =
  /\s*translate\([^)]+\)\s*scale\([^)]+\)\s*translate\([^)]+\)\s*$/

/**
 * Mermaid puts the visible shape (rect / polygon / stadium path) in
 * `g.label-container` and the text in sibling `g.label > foreignObject`.
 * Theme letter-spacing + slightly-short FO widths clip glyphs; multi-line
 * `<br/>` labels also need real height. Fix by:
 *  1) measuring the label in-DOM and growing the foreignObject
 *  2) scaling the shape group so it encloses the label group
 */
export function fitMermaidLabels(container: HTMLElement | ShadowRoot): void {
  const svg = (container as ParentNode).querySelector('svg')
  if (!svg) return

  const PAD_X = 16
  const PAD_Y = 12

  svg.querySelectorAll('g.node').forEach((node) => {
    const g = node as SVGGElement
    const fo = g.querySelector('foreignObject') as SVGForeignObjectElement | null
    if (!fo) return

    const hostDiv = fo.querySelector('div') as HTMLElement | null
    const label = (fo.querySelector('.nodeLabel, p, span, div') as HTMLElement | null) ?? hostDiv
    if (!label) return

    const multiline = !!fo.querySelector('br') || (label.innerText || '').includes('\n')

    if (hostDiv) {
      hostDiv.style.maxWidth = 'none'
      hostDiv.style.letterSpacing = 'normal'
      hostDiv.style.wordSpacing = 'normal'
      hostDiv.style.overflow = 'visible'
      hostDiv.style.width = 'max-content'
      hostDiv.style.whiteSpace = multiline ? 'normal' : 'nowrap'
      hostDiv.style.lineHeight = '1.35'
      hostDiv.style.textAlign = 'center'
    }

    label.style.letterSpacing = 'normal'
    label.style.wordSpacing = 'normal'
    label.style.maxWidth = 'none'
    label.style.width = 'max-content'
    label.style.whiteSpace = multiline ? 'normal' : 'nowrap'
    label.style.overflow = 'visible'
    label.style.lineHeight = '1.35'
    label.style.textAlign = 'center'

    const contentW = Math.ceil(Math.max(label.scrollWidth, hostDiv?.scrollWidth ?? 0, 1))
    const contentH = Math.ceil(Math.max(label.scrollHeight, hostDiv?.scrollHeight ?? 0, 1))

    const oldW = Number(fo.getAttribute('width') || 0)
    const oldH = Number(fo.getAttribute('height') || 0)
    const newW = Math.max(oldW, contentW + PAD_X)
    const newH = Math.max(oldH, contentH + PAD_Y)
    const dW = newW - oldW
    const dH = newH - oldH

    fo.setAttribute('width', String(newW))
    fo.setAttribute('height', String(newH))
    if (dW) fo.setAttribute('x', String(Number(fo.getAttribute('x') || 0) - dW / 2))
    if (dH) fo.setAttribute('y', String(Number(fo.getAttribute('y') || 0) - dH / 2))
    fo.style.overflow = 'visible'

    const foX = Number(fo.getAttribute('x') || 0)
    const foY = Number(fo.getAttribute('y') || 0)
    const labelRect = g.querySelector('g.label > rect')
    if (labelRect) {
      labelRect.setAttribute('x', String(foX))
      labelRect.setAttribute('y', String(foY))
      labelRect.setAttribute('width', String(newW))
      labelRect.setAttribute('height', String(newH))
    }

    const shapeGroup = g.querySelector(
      ':scope > .label-container, :scope > g.label-container, :scope > g.basic, :scope > .basic',
    ) as SVGGElement | null
    const labelGroup = g.querySelector(':scope > g.label') as SVGGElement | null
    if (!shapeGroup || !labelGroup) return

    let sb: DOMRect
    let lb: DOMRect
    try {
      sb = shapeGroup.getBBox()
      lb = labelGroup.getBBox()
    } catch {
      return
    }
    if (sb.width < 1 || sb.height < 1) return

    // Diamonds / stadiums need extra room so labels aren't flush with strokes.
    const hasPolygon = !!shapeGroup.querySelector('polygon')
    const hasPath = !!shapeGroup.querySelector('path')
    const padW = hasPolygon ? 32 : 22
    const padH = hasPolygon ? 32 : hasPath ? 26 : 20
    const sx = Math.max(1, (lb.width + padW) / sb.width)
    const sy = Math.max(1, (lb.height + padH) / sb.height)
    if (sx <= 1.01 && sy <= 1.01) return

    const cx = sb.x + sb.width / 2
    const cy = sb.y + sb.height / 2
    const prev = (shapeGroup.getAttribute('transform') || '').replace(FIT_TRANSFORM_RE, '').trim()
    shapeGroup.setAttribute(
      'transform',
      `${prev} translate(${cx} ${cy}) scale(${sx} ${sy}) translate(${-cx} ${-cy})`.trim(),
    )
  })

  try {
    const box = (svg as SVGSVGElement).getBBox()
    const pad = 20
    const x = box.x - pad
    const y = box.y - pad
    const w = box.width + pad * 2
    const h = box.height + pad * 2
    svg.setAttribute('viewBox', `${x} ${y} ${w} ${h}`)
    svg.removeAttribute('width')
    svg.removeAttribute('height')
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet')
    ;(svg as SVGElement).style.width = '100%'
    ;(svg as SVGElement).style.maxWidth = '100%'
    ;(svg as SVGElement).style.height = 'auto'
  } catch {
    // ignore
  }
}

function ensureShadow(host: HTMLElement): ShadowRoot {
  return host.shadowRoot ?? host.attachShadow({ mode: 'open' })
}

function mountSvgInShadow(host: HTMLElement, svg: string): HTMLElement {
  host.textContent = ''
  const shadow = ensureShadow(host)
  shadow.innerHTML = `<style>${SHADOW_STYLES}</style><div class="wrap">${svg}</div>`
  return shadow.querySelector('.wrap') as HTMLElement
}

function mountErrorInShadow(host: HTMLElement, msg: string, code: string): void {
  host.textContent = ''
  const shadow = ensureShadow(host)
  shadow.innerHTML =
    `<style>${SHADOW_STYLES}</style>` +
    `<div class="error">Mermaid 渲染失败：${escapeHtml(msg)}` +
    `<code>${escapeHtml(code)}</code></div>`
}

/**
 * Rasterize SVG markup. Mounts into an isolated host first so foreignObject
 * labels are measured/painted without article theme CSS.
 */
export async function svgToPngDataUrl(svg: string, scale = 2): Promise<string> {
  const host = document.createElement('div')
  host.style.cssText =
    'position:fixed;left:-10000px;top:0;width:800px;opacity:0;pointer-events:none;'
  document.body.appendChild(host)
  try {
    const wrap = mountSvgInShadow(host, svg)
    await waitFonts()
    await nextFrame()
    fitMermaidLabels(wrap)
    await nextFrame()

    const svgEl = wrap.querySelector('svg')
    if (!svgEl) throw new Error('无效的 Mermaid SVG')

    // Give the SVG explicit pixel size for the rasterizer.
    const bbox = svgEl.getBoundingClientRect()
    const width = Math.max(1, Math.ceil(bbox.width || 320))
    const height = Math.max(1, Math.ceil(bbox.height || 180))
    svgEl.setAttribute('width', String(width))
    svgEl.setAttribute('height', String(height))
    if (!svgEl.getAttribute('xmlns')) {
      svgEl.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    }

    // foreignObject often won't paint via Image(blob). Draw the host via
    // SVG outerHTML only works for plain SVG text; for HTML labels, snapshot
    // by cloning into a plain SVG-less canvas path: use the rendered SVG
    // serialization AND hope FO works when inlined as data URI from same
    // document fonts — fallback: draw via <img> of serialized SVG.
    const serialized = new XMLSerializer().serializeToString(svgEl)
    const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    try {
      const img = await loadImage(url)
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(width * scale)
      canvas.height = Math.round(height * scale)
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('无法创建 canvas')
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      return canvas.toDataURL('image/png')
    } finally {
      URL.revokeObjectURL(url)
    }
  } finally {
    host.remove()
  }
}

function removeMermaidTempDom(id: string): void {
  document.getElementById(id)?.remove()
  document.getElementById(`d${id}`)?.remove()
  document.getElementById(`i${id}`)?.remove()
}

/** Remove orphan Mermaid error graphics left on document.body by failed renders. */
function scrubOrphanMermaidErrors(): void {
  for (const el of Array.from(document.querySelectorAll('body > div[id^="dgzh-mmd-"], body > svg[id^="gzh-mmd-"]'))) {
    el.remove()
  }
  // Also catch Mermaid's default error SVG if id scheme differs.
  for (const el of Array.from(document.body.querySelectorAll('svg'))) {
    if (el.closest('.gzh-mermaid')) continue
    if (/Syntax error in text/i.test(el.textContent ?? '')) {
      el.closest('div[id]')?.remove() ?? el.remove()
    }
  }
}

export async function renderMermaidSvg(code: string): Promise<string> {
  const mermaid = await getMermaid()
  const id = `gzh-mmd-${++renderSeq}`
  try {
    const { svg } = await mermaid.render(id, code.trim())
    // Belt-and-suspenders: never surface Mermaid's built-in error graphic.
    if (/Syntax error in text/i.test(svg)) {
      throw new Error('Mermaid 语法错误')
    }
    return svg
  } finally {
    removeMermaidTempDom(id)
  }
}

export async function renderMermaidPng(code: string): Promise<string> {
  const svg = await renderMermaidSvg(code)
  return svgToPngDataUrl(svg)
}

/**
 * Render all `.gzh-mermaid` blocks inside a live preview root.
 * Uses Shadow DOM so article theme letter-spacing/font rules cannot widen
 * labels past Mermaid's measured box sizes.
 */
export async function renderMermaidBlocks(root: HTMLElement): Promise<void> {
  const nodes = Array.from(root.querySelectorAll<HTMLElement>('.gzh-mermaid'))
  if (nodes.length === 0) return

  await waitFonts()
  scrubOrphanMermaidErrors()

  for (const el of nodes) {
    if (el.dataset.fitted === '1' && el.shadowRoot?.querySelector('svg')) {
      continue
    }
    const attr = el.getAttribute('data-source')
    let code = ''
    try {
      code = (attr ? decodeURIComponent(attr) : (el.textContent ?? '')).trim()
    } catch {
      code = (el.textContent ?? '').trim()
    }
    if (!code) continue
    try {
      const svg = await renderMermaidSvg(code)
      if (!root.contains(el)) return
      el.classList.remove('gzh-mermaid--error')
      const wrap = mountSvgInShadow(el, svg)
      await nextFrame()
      if (!root.contains(el)) return
      fitMermaidLabels(wrap)
      el.dataset.fitted = '1'
    } catch (e) {
      if (!root.contains(el)) return
      el.classList.add('gzh-mermaid--error')
      delete el.dataset.fitted
      const raw = e instanceof Error ? e.message : String(e)
      const msg = /Syntax error|Parse error|Lexical error/i.test(raw)
        ? '语法错误，请检查 Mermaid 代码'
        : raw
      mountErrorInShadow(el, msg, code)
    }
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
