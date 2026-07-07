// Selectors for mp.weixin.qq.com, centralized so they are easy to maintain
// when the platform UI changes. Each finder tries multiple candidates.

export interface ElementFinder {
  el: HTMLElement
  label: string
}

function queryAll<T extends HTMLElement>(...selectors: Array<string | string[]>): T[] {
  const flat = selectors.flat()
  const out: T[] = []
  for (const s of flat) {
    out.push(...Array.from(document.querySelectorAll<T>(s)))
  }
  return out
}

function isVisibleEl(el: HTMLElement): boolean {
  if (el.offsetParent == null) return false
  const r = el.getBoundingClientRect()
  return r.height > 4 && r.width > 4
}

export function findTitleInput(): HTMLElement | null {
  // 1. Classic inputs/textareas by id/name/placeholder. Skip zero-height
  //    "sync" fields (e.g. the hidden textarea#title that mirrors the
  //    ProseMirror title editor) — they look visible to offsetParent but
  //    aren't the real editor.
  const inputs = queryAll<HTMLInputElement | HTMLTextAreaElement>(
    '#title',
    'input[name="title"]',
    'textarea[name="title"]',
    'input[placeholder*="标题"]',
    'textarea[placeholder*="标题"]',
    'input[placeholder*="请输入标题"]',
    'textarea[placeholder*="请输入标题"]',
  )
  const visibleInput = inputs.find(isVisibleEl)
  if (visibleInput) return visibleInput

  // 2. Contenteditable title (modern editor): placeholder / data-placeholder /
  //    aria-label containing "标题".
  const editables = queryAll<HTMLElement>(
    '[contenteditable="true"]',
    '[contenteditable=""]',
  ).filter(isVisibleEl)
  const byPlaceholder = editables.find((el) => {
    const ph = (
      el.getAttribute('placeholder') ??
      el.getAttribute('data-placeholder') ??
      el.getAttribute('aria-label') ??
      ''
    )
    return ph.includes('标题')
  })
  if (byPlaceholder) return byPlaceholder

  // 3. Elements whose class hints "title" and are editable-ish.
  const byClass = queryAll<HTMLElement>(
    '.title_input',
    '.title-input',
    '.article-title',
    '.appmsg-title',
    '.title-editor__input [contenteditable]',
    '[class*="title"][contenteditable]',
    '[class*="Title"][contenteditable]',
  ).filter(isVisibleEl)
  return byClass[0] ?? null
}

export function findBodyEditor(): {
  kind: 'iframe' | 'contenteditable'
  el: HTMLElement
} | null {
  // UEditor-style iframe body
  const iframes = queryAll<HTMLIFrameElement>(
    ['iframe[id^="ueditor"]', 'iframe.edui-iframe', 'iframe#ueditor_0'],
  )
  for (const f of iframes) {
    if (f.offsetParent == null) continue
    try {
      const doc = f.contentDocument
      if (doc && doc.body) {
        return { kind: 'iframe', el: f }
      }
    } catch {
      // cross-origin — skip
    }
  }
  // Modern contenteditable body
  const editables = queryAll<HTMLElement>(
    [
      '[contenteditable="true"]',
      '.ProseMirror',
      '.edui-body-container',
      'div[role="textbox"]',
    ],
  )
  // Prefer the largest contenteditable in the editor area.
  const visible = editables.filter((el) => el.offsetParent != null)
  if (visible.length > 0) {
    visible.sort((a, b) => b.getBoundingClientRect().height - a.getBoundingClientRect().height)
    return { kind: 'contenteditable', el: visible[0] }
  }
  return null
}

export function findAuthorInput(): HTMLElement | null {
  const candidates = queryAll<HTMLInputElement>(
    ['#author', 'input[name="author"]', 'input[placeholder*="作者"]'],
  )
  return candidates.find((el) => el.offsetParent != null) ?? null
}

export function findDigestInput(): HTMLElement | null {
  const candidates = queryAll<HTMLTextAreaElement | HTMLInputElement>(
    ['#digest', 'textarea[name="digest"]', 'textarea[placeholder*="摘要"]', 'input[name="digest"]'],
  )
  return candidates.find((el) => el.offsetParent != null) ?? null
}

export function findPublishButton(): HTMLElement | null {
  // The "发布" / "群发" button. Text-based search is most reliable.
  const buttons = queryAll<HTMLElement>(
    'button',
    'a.weui-desktop-btn_primary',
    '.weui-desktop-btn_primary',
  )
  const byText = buttons.filter((el) => {
    const t = (el.textContent ?? '').trim()
    return t === '发布' || t === '群发' || t === '发表'
  })
  return byText.find((el) => el.offsetParent != null) ?? null
}

function normText(s: string): string {
  return (s ?? '').replace(/\s+/g, '').trim()
}

/** Clickable-ish elements that may host the "new article" entry. */
function clickableCandidates(): HTMLElement[] {
  return queryAll<HTMLElement>(
    'a',
    'button',
    'span',
    'div.weui-desktop-card',
    'div.weui-desktop-btn',
    'li',
    '[role="button"]',
  )
}

/** Find an ancestor (or self) whose normalized text equals `label`. */
function closestByText(el: HTMLElement, label: string): HTMLElement | null {
  let cur: HTMLElement | null = el
  while (cur && cur !== document.body) {
    if (normText(cur.textContent) === label) return cur
    cur = cur.parentElement
  }
  return null
}

/** Find the "新的创作" section container, then the "文章" item inside it. */
function findArticleItemInCreationSection(): HTMLElement | null {
  // Locate the "新的创作" heading-like element.
  const all = queryAll<HTMLElement>('div', 'section', 'span', 'h2', 'h3', 'h4', 'p')
  const heading = all.find(
    (el) => el.offsetParent != null && normText(el.textContent) === '新的创作',
  )
  if (!heading) return null
  // The section container is the heading itself or its closest block ancestor.
  const container: HTMLElement = heading.closest('div, section') ?? heading
  // Inside the container, find a clickable item whose text is exactly "文章".
  const items = queryAll<HTMLElement>('a', 'button', 'div', 'span', 'li', '[role="button"]')
  const visible = items.filter(
    (el) =>
      el.offsetParent != null &&
      container.contains(el) &&
      normText(el.textContent) === '文章',
  )
  if (visible.length === 0) return null
  visible.sort(
    (a, b) =>
      a.getBoundingClientRect().width * a.getBoundingClientRect().height -
      b.getBoundingClientRect().width * b.getBoundingClientRect().height,
  )
  return visible[0]
}

export function findNewArticleEntry(): HTMLElement | null {
  // 1. New-style backend: the "新的创作" section's first item is labeled "文章".
  const inSection = findArticleItemInCreationSection()
  if (inSection) return inSection

  // 2. Exact-normalized labels (legacy / other layouts).
  const exact = ['新建图文', '图文消息', '新建图文消息', '写新图文', '新的创作', '文章']
  // Looser labels only matched on clearly clickable elements (a/button/[role]).
  const loose = ['图文', '新建', '写新']

  const all = clickableCandidates()
  const visible = all.filter((el) => el.offsetParent != null)

  const matchVisible = (labels: string[], restrictClickable: boolean): HTMLElement[] =>
    visible.filter((el) => {
      if (restrictClickable) {
        const tag = el.tagName.toLowerCase()
        if (tag !== 'a' && tag !== 'button' && !el.getAttribute('role')) return false
      }
      const t = normText(el.textContent)
      if (!t || t.length > 12) return false // avoid giant containers
      return labels.some((l) => t === l)
    })

  const pickSmallest = (els: HTMLElement[]): HTMLElement | null => {
    if (els.length === 0) return null
    els.sort(
      (a, b) =>
        a.getBoundingClientRect().width * a.getBoundingClientRect().height -
        b.getBoundingClientRect().width * b.getBoundingClientRect().height,
    )
    return els[0]
  }

  // For the generic '文章' match, require it to live under a "新的创作" ancestor
  // so we don't click an unrelated nav link.
  const articleMatches = matchVisible(['文章'], false).filter((el) => closestByText(el, '新的创作'))
  const articlePick = pickSmallest(articleMatches)
  if (articlePick) return articlePick

  return (
    pickSmallest(matchVisible(exact.filter((l) => l !== '文章'), false)) ??
    pickSmallest(matchVisible(loose, true))
  )
}

/** Extract the 公众号 session token from the current page URL or DOM. */
export function extractToken(): string | null {
  try {
    const fromUrl = new URL(location.href).searchParams.get('token')
    if (fromUrl) return fromUrl
  } catch {
    // ignore
  }
  // Some pages embed the token in a meta/script; best-effort regex on the DOM.
  const m = /["'?&]token=([a-zA-Z0-9_-]{6,})/.exec(document.documentElement.outerHTML)
  return m ? m[1] : null
}

/** Known "new 图文" editor URL (classic). The token is required. */
export function newArticleUrl(token: string): string {
  return (
    'https://mp.weixin.qq.com/cgi-bin/appmsg?t=media/appmsg_edit' +
    '&action=edit&type=77&isNeed=1&token=' +
    encodeURIComponent(token) +
    '&lang=zh_CN'
  )
}

export function isOnEditorPage(): boolean {
  return (
    /appmsg_edit|appmsg.*edit|create=1/.test(location.href) ||
    findTitleInput() != null
  )
}

// ---- 封面 (cover) ----

/** The cover setting area on the editor page. */
export function findCoverArea(): HTMLElement | null {
  return (
    document.querySelector<HTMLElement>(
      '.setting-group__cover_area, .setting-group__cover_primary, .js_cover_btn_area',
    ) ?? null
  )
}

/** The drag-and-drop target for the cover. */
export function findCoverDropArea(): HTMLElement | null {
  return (
    document.querySelector<HTMLElement>(
      '.cover_drop_inner_wrp, .select-cover_outer_drop, .select-cover__btn',
    ) ?? null
  )
}

/** The hidden WebUploader file input inside the cover upload container. */
export function findCoverFileInput(): HTMLInputElement | null {
  const inputs = queryAll<HTMLInputElement>('input[type="file"]')
  return (
    inputs.find((el) => {
      const accept = el.getAttribute('accept') || ''
      if (!accept.includes('image')) return false
      // The cover uploader lives under a cover-related ancestor.
      return !!el.closest(
        '.setting-group__cover_area, .js_cover_btn_area, .weui-desktop-img-picker__list__area, [class*="cover"]',
      )
    }) ?? null
  )
}

/** The crop-step confirm button ("确认" / "完成" / "确定") shown in the
 *  "编辑封面" modal after a cover image is picked. Best-effort. */
export function findCoverCropConfirm(): HTMLElement | null {
  const all = queryAll<HTMLElement>('button, a.weui-desktop-btn, .weui-desktop-btn, .weui-desktop-dialog__btn')
  const labels = ['确认', '完成', '完成裁剪', '裁剪', '确定']
  // Prefer a visible confirm button that looks primary (green) — it's the
  // "确认" action in the 编辑封面 modal.
  const visible = all.filter(
    (el) => el.offsetParent != null && labels.includes(normText(el.textContent)),
  )
  if (visible.length === 0) return null
  const primary = visible.find((el) =>
    /weui-desktop-btn_primary|btn_primary|primary/i.test(el.className || ''),
  )
  return primary ?? visible[0]
}
