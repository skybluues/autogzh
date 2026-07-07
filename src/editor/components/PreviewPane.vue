<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useArticleStore } from '@/editor/stores/article'
import { useSettingsStore } from '@/editor/stores/settings'
import { renderMarkdown } from '@/editor/lib/render'

const article = useArticleStore()
const settings = useSettingsStore()

const previewHtml = computed(() => renderMarkdown(article.content).html)

const paperRef = ref<HTMLElement | null>(null)

function hydrateMarkers(): void {
  const root = paperRef.value
  if (!root) return
  const markers = Array.from(root.querySelectorAll<HTMLElement>('.gzh-img-marker'))
  markers.forEach((el, idx) => {
    el.dataset.index = String(idx)
    const prompt = decodeURIComponent(el.dataset.prompt ?? '')
    const img = article.markerImages[idx]
    const status = article.markerStatus[idx]
    if (img) {
      const wrapper = document.createElement('div')
      wrapper.className = 'gzh-ai-img'
      wrapper.dataset.index = String(idx)
      const imgEl = document.createElement('img')
      imgEl.src = img
      imgEl.alt = 'AI 配图'
      const badge = document.createElement('span')
      badge.className = 'gzh-ai-img__badge'
      badge.textContent = 'AI生成'
      const regen = document.createElement('button')
      regen.className = 'gzh-ai-img__regen'
      regen.dataset.action = 'regen'
      regen.dataset.index = String(idx)
      regen.textContent = '换一张'
      wrapper.append(imgEl, badge, regen)
      el.replaceWith(wrapper)
    } else if (status === 'loading') {
      el.classList.add('gzh-img-marker--loading')
      el.innerHTML =
        '<span class="gzh-img-marker__icon">⏳</span><span class="gzh-img-marker__text">正在生成配图…</span>'
    } else if (status === 'error') {
      el.classList.add('gzh-img-marker--error')
      const msg = article.markerError[idx] ?? '生成失败'
      el.innerHTML =
        '<span class="gzh-img-marker__icon">⚠️</span><span class="gzh-img-marker__text">点击重试：' +
        msg +
        '</span>'
    } else {
      el.classList.remove('gzh-img-marker--loading', 'gzh-img-marker--error')
      const label = prompt ? '配图：' + prompt : '点击生成配图'
      el.innerHTML =
        '<span class="gzh-img-marker__icon">🖼️</span><span class="gzh-img-marker__text">' +
        label +
        '</span>'
    }
  })
}

async function rerender(): Promise<void> {
  await nextTick()
  hydrateMarkers()
}

watch(previewHtml, rerender, { immediate: true })
watch(() => article.markerImages, rerender, { deep: true })
watch(() => article.markerStatus, rerender, { deep: true })
watch(() => article.markerError, rerender, { deep: true })

function promptFor(index: number): string {
  const root = paperRef.value
  if (!root) return ''
  // Re-render fresh markers to read prompt by index (images may have
  // replaced them in the live DOM).
  const tmp = document.createElement('div')
  tmp.innerHTML = previewHtml.value
  const el = tmp.querySelectorAll<HTMLElement>('.gzh-img-marker')[index]
  return el ? decodeURIComponent(el.dataset.prompt ?? '') : ''
}

async function onGenerate(index: number): Promise<void> {
  if (article.markerStatus[index] === 'loading') return
  const prompt = promptFor(index)
  await article.generateForMarker(index, prompt, settings.snapshot())
}

function onRegen(index: number): void {
  const prompt = promptFor(index)
  article.clearMarker(index)
  void article.generateForMarker(index, prompt, settings.snapshot())
}

function onClick(e: MouseEvent): void {
  const target = e.target as HTMLElement
  const regenBtn = target.closest<HTMLElement>('[data-action="regen"]')
  if (regenBtn) {
    e.stopPropagation()
    const idx = Number(regenBtn.dataset.index)
    onRegen(idx)
    return
  }
  const marker = target.closest<HTMLElement>('.gzh-img-marker')
  if (marker && marker.dataset.index != null) {
    void onGenerate(Number(marker.dataset.index))
  }
}
</script>

<template>
  <section class="preview-pane">
    <div class="preview-pane__head">
      <span>预览</span>
      <span class="preview-pane__theme">主题：{{ settings.themeId }}</span>
    </div>
    <div class="preview-pane__scroll">
      <div
        ref="paperRef"
        class="preview-pane__paper"
        :data-theme="settings.themeId"
        @click="onClick"
        v-html="previewHtml"
      />
    </div>
  </section>
</template>

<style scoped>
.preview-pane {
  display: flex;
  flex-direction: column;
  flex: 1 1 0;
  min-width: 0;
  background: var(--bg-soft);
}
.preview-pane__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 16px;
  font-size: 12px;
  color: var(--text-soft);
  border-bottom: 1px solid var(--border);
  background: #fff;
}
.preview-pane__theme {
  font-size: 11px;
}
.preview-pane__scroll {
  flex: 1;
  overflow: auto;
  padding: 24px;
  display: flex;
  justify-content: center;
}
.preview-pane__paper {
  width: 100%;
  max-width: 680px;
  background: #fff;
  border-radius: var(--radius);
  padding: 32px 40px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
}
</style>
