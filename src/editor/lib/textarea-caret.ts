/** Measure / scroll a textarea caret without relying on browser focus scrolling. */

export function getCaretCoords(
  textarea: HTMLTextAreaElement,
  position: number,
): { top: number; height: number } {
  const style = getComputedStyle(textarea)
  const div = document.createElement('div')
  const span = document.createElement('span')

  div.style.position = 'absolute'
  div.style.visibility = 'hidden'
  div.style.whiteSpace = 'pre-wrap'
  div.style.overflowWrap = 'break-word'
  div.style.top = '0'
  div.style.left = '-9999px'
  div.style.boxSizing = style.boxSizing
  div.style.width = `${textarea.clientWidth}px`
  div.style.height = 'auto'
  div.style.padding = style.padding
  div.style.border = style.border
  div.style.font = style.font
  div.style.lineHeight = style.lineHeight
  div.style.letterSpacing = style.letterSpacing
  div.style.textIndent = style.textIndent
  div.style.textTransform = style.textTransform
  div.style.wordSpacing = style.wordSpacing
  div.style.tabSize = style.tabSize

  const value = textarea.value
  const pos = Math.max(0, Math.min(position, value.length))
  div.textContent = value.slice(0, pos)
  span.textContent = value.slice(pos) || '.'
  div.appendChild(span)
  document.body.appendChild(div)

  const top = span.offsetTop
  const height = span.offsetHeight || parseFloat(style.lineHeight) || 20
  document.body.removeChild(div)
  return { top, height }
}

/** Distance from caret to the top of the visible textarea viewport. */
export function caretViewOffset(textarea: HTMLTextAreaElement, position: number): number {
  return getCaretCoords(textarea, position).top - textarea.scrollTop
}

/** Scroll so `position` sits at the same viewport offset as before. */
export function scrollToCaretOffset(
  textarea: HTMLTextAreaElement,
  position: number,
  viewOffset: number,
): void {
  const { top } = getCaretCoords(textarea, position)
  const max = Math.max(0, textarea.scrollHeight - textarea.clientHeight)
  textarea.scrollTop = Math.min(max, Math.max(0, top - viewOffset))
}

export function ratioOf(el: HTMLElement): number {
  const max = el.scrollHeight - el.clientHeight
  if (max <= 0) return 0
  return el.scrollTop / max
}

export function applyScrollRatio(el: HTMLElement, ratio: number): void {
  const max = el.scrollHeight - el.clientHeight
  el.scrollTop = max <= 0 ? 0 : ratio * max
}
