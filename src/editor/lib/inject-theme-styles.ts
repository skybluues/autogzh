import { buildPreviewCss } from './theme'
import { themes } from './themes'

let injected = false

/** Inject a single <style> tag containing every theme's preview rules. */
export function injectThemeStyles(): void {
  if (injected) return
  const css = themes.map((t) => buildPreviewCss(t)).join('\n\n')
  const style = document.createElement('style')
  style.id = 'autogzh-theme-styles'
  style.textContent = css
  document.head.appendChild(style)
  injected = true
}
