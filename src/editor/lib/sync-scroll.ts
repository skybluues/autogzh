import { onMounted, onUnmounted } from 'vue'

type ElGetter = () => HTMLElement | null | undefined

/**
 * Keep two scroll containers in sync by percentage of scrollable range.
 * Resolves elements lazily so late-mounted panes still bind.
 */
export function useSyncScroll(getA: ElGetter, getB: ElGetter): void {
  let locked = false
  let attachedA: HTMLElement | null = null
  let attachedB: HTMLElement | null = null
  let tries = 0
  let retryTimer: ReturnType<typeof setTimeout> | null = null

  function ratioOf(el: HTMLElement): number {
    const max = el.scrollHeight - el.clientHeight
    if (max <= 0) return 0
    return el.scrollTop / max
  }

  function applyRatio(el: HTMLElement, ratio: number): void {
    const max = el.scrollHeight - el.clientHeight
    el.scrollTop = max <= 0 ? 0 : ratio * max
  }

  function syncFrom(source: HTMLElement, target: HTMLElement): void {
    if (locked) return
    locked = true
    applyRatio(target, ratioOf(source))
    requestAnimationFrame(() => {
      locked = false
    })
  }

  function onScrollA(e: Event): void {
    const target = getB()
    if (!target) return
    syncFrom(e.currentTarget as HTMLElement, target)
  }

  function onScrollB(e: Event): void {
    const target = getA()
    if (!target) return
    syncFrom(e.currentTarget as HTMLElement, target)
  }

  function detach(): void {
    attachedA?.removeEventListener('scroll', onScrollA)
    attachedB?.removeEventListener('scroll', onScrollB)
    attachedA = null
    attachedB = null
  }

  function attach(): boolean {
    const a = getA() ?? null
    const b = getB() ?? null
    if (!a || !b) return false
    if (a === attachedA && b === attachedB) return true
    detach()
    attachedA = a
    attachedB = b
    attachedA.addEventListener('scroll', onScrollA, { passive: true })
    attachedB.addEventListener('scroll', onScrollB, { passive: true })
    return true
  }

  function ensureAttached(): void {
    if (attach()) return
    if (tries >= 20) return
    tries += 1
    retryTimer = setTimeout(ensureAttached, 50)
  }

  onMounted(() => {
    ensureAttached()
  })

  onUnmounted(() => {
    if (retryTimer) clearTimeout(retryTimer)
    detach()
  })
}

export function scrollElFrom(
  pane: { value: { scrollEl?: HTMLElement | null } | null | undefined },
): ElGetter {
  return () => pane.value?.scrollEl ?? null
}
