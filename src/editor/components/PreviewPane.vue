<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'
import { useArticleStore } from '@/editor/stores/article'
import { useSettingsStore } from '@/editor/stores/settings'
import { renderMarkdown } from '@/editor/lib/render'
import { renderMermaidBlocks } from '@/editor/lib/mermaid'
import { applyScrollRatio, ratioOf } from '@/editor/lib/textarea-caret'

const article = useArticleStore()
const settings = useSettingsStore()

const previewHtml = computed(() => renderMarkdown(article.content).html)

const paperRef = ref<HTMLElement | null>(null)
const scrollRef = ref<HTMLElement | null>(null)
const replaceInput = ref<HTMLInputElement | null>(null)
const replaceAssetName = ref<string | null>(null)
let mermaidTimer: ReturnType<typeof setTimeout> | null = null
let mermaidGen = 0

defineExpose({
  get scrollEl() {
    return scrollRef.value
  },
})

function hydrateLocalImages(): void {
  const root = paperRef.value
  if (!root) return
  root.querySelectorAll<HTMLImageElement>('img.gzh-local-img[data-asset]').forEach((img) => {
    if (img.closest('.gzh-ai-img')) return
    const name = img.dataset.asset ?? ''
    const dataUrl = article.assets[name]
    const wrapper = document.createElement('div')
    wrapper.className = 'gzh-ai-img'
    wrapper.dataset.source = 'local'
    wrapper.dataset.asset = name
    const imgEl = document.createElement('img')
    imgEl.alt = img.alt || '本地图片'
    if (dataUrl) {
      imgEl.src = dataUrl
    } else {
      imgEl.alt = `缺少文件 ${name}`
      wrapper.classList.add('gzh-ai-img--missing')
    }
    const badge = document.createElement('span')
    badge.className = 'gzh-ai-img__badge'
    badge.textContent = '本地'
    const action = document.createElement('button')
    action.className = 'gzh-ai-img__regen'
    action.dataset.action = 'replace-local'
    action.dataset.asset = name
    action.textContent = '更换'
    wrapper.append(imgEl, badge, action)
    img.replaceWith(wrapper)
  })
}

function hydrateMarkers(): void {
  const root = paperRef.value
  if (!root) return
  hydrateLocalImages()
  const markers = Array.from(root.querySelectorAll<HTMLElement>('.gzh-img-marker'))
  markers.forEach((el, idx) => {
    el.dataset.index = String(idx)
    const prompt = decodeURIComponent(el.dataset.prompt ?? '')
    const img = article.aiImages[idx]
    const status = article.aiStatus[idx]
    if (img) {
      const wrapper = document.createElement('div')
      wrapper.className = 'gzh-ai-img'
      wrapper.dataset.index = String(idx)
      wrapper.dataset.source = 'ai'
      const imgEl = document.createElement('img')
      imgEl.src = img
      imgEl.alt = prompt ? `AI 配图：${prompt}` : 'AI 配图'
      const badge = document.createElement('span')
      badge.className = 'gzh-ai-img__badge'
      badge.textContent = 'AI生成'
      const action = document.createElement('button')
      action.className = 'gzh-ai-img__regen'
      action.dataset.index = String(idx)
      action.dataset.action = 'regen'
      action.textContent = '换一张'
      wrapper.append(imgEl, badge, action)
      el.replaceWith(wrapper)
    } else if (status === 'loading') {
      el.classList.add('gzh-img-marker--loading')
      el.innerHTML =
        '<span class="gzh-img-marker__icon">⏳</span><span class="gzh-img-marker__text">正在生成配图…</span>'
    } else if (status === 'error') {
      el.classList.add('gzh-img-marker--error')
      const msg = article.aiError[idx] ?? '生成失败'
      el.innerHTML =
        '<span class="gzh-img-marker__icon">⚠️</span><span class="gzh-img-marker__text">点击重试：' +
        msg +
        '</span>'
    } else {
      el.classList.remove('gzh-img-marker--loading', 'gzh-img-marker--error')
      const label = prompt ? 'AI 配图：' + prompt : '点击生成 AI 配图'
      el.innerHTML =
        '<span class="gzh-img-marker__icon">🖼️</span><span class="gzh-img-marker__text">' +
        label +
        '</span>'
    }
  })
}

function syncPreviewToMarkdown(): void {
  const sc = scrollRef.value
  const md = document.querySelector<HTMLTextAreaElement>('.markdown-pane__textarea')
  if (!sc || !md) return
  applyScrollRatio(sc, ratioOf(md))
}

function scheduleMermaid(): void {
  const gen = ++mermaidGen
  if (mermaidTimer) clearTimeout(mermaidTimer)
  mermaidTimer = setTimeout(() => {
    void (async () => {
      if (gen !== mermaidGen) return
      const root = paperRef.value
      if (!root) return
      await renderMermaidBlocks(root)
      // Follow editor after height changes; don't keep a stale absolute scrollTop.
      syncPreviewToMarkdown()
    })()
  }, 320)
}

async function rerenderContent(): Promise<void> {
  await nextTick()
  // Always reset — hydrate mutates DOM (replaces markers with <img>), so
  // relying on v-html alone can leave stale images after markers are deleted.
  const root = paperRef.value
  if (root) root.innerHTML = previewHtml.value
  hydrateMarkers()
  // Match markdown (which pins to the insertion caret), not the old preview offset.
  syncPreviewToMarkdown()
  scheduleMermaid()
}

async function rerenderMarkers(): Promise<void> {
  await nextTick()
  const root = paperRef.value
  if (root) root.innerHTML = previewHtml.value
  hydrateMarkers()
  syncPreviewToMarkdown()
  scheduleMermaid()
}

watch(previewHtml, rerenderContent, { immediate: true, flush: 'post' })
watch(() => article.aiImages, rerenderMarkers, { deep: true, flush: 'post' })
watch(() => article.aiStatus, rerenderMarkers, { deep: true, flush: 'post' })
watch(() => article.aiError, rerenderMarkers, { deep: true, flush: 'post' })
watch(() => article.assets, rerenderMarkers, { deep: true, flush: 'post' })

onUnmounted(() => {
  if (mermaidTimer) clearTimeout(mermaidTimer)
  mermaidGen++
})

function promptFor(index: number): string {
  const tmp = document.createElement('div')
  tmp.innerHTML = previewHtml.value
  const el = tmp.querySelectorAll<HTMLElement>('.gzh-img-marker')[index]
  return el ? decodeURIComponent(el.dataset.prompt ?? '') : ''
}

async function onGenerate(index: number): Promise<void> {
  if (article.aiStatus[index] === 'loading') return
  const prompt = promptFor(index)
  await article.generateForMarker(index, prompt, settings.snapshot())
}

function onRegen(index: number): void {
  const prompt = promptFor(index)
  article.clearAiImage(index)
  void article.generateForMarker(index, prompt, settings.snapshot())
}

function onReplaceLocal(asset: string): void {
  replaceAssetName.value = asset
  replaceInput.value?.click()
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error ?? new Error('读取图片失败'))
    reader.readAsDataURL(file)
  })
}

async function onReplaceFile(e: Event): Promise<void> {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  const name = replaceAssetName.value
  replaceAssetName.value = null
  if (!file || !name) {
    input.value = ''
    return
  }
  try {
    const dataUrl = await readAsDataUrl(file)
    article.setAsset(name, dataUrl)
  } catch {
    // ignore read errors
  } finally {
    input.value = ''
  }
}

function onClick(e: MouseEvent): void {
  const target = e.target as HTMLElement
  const replaceBtn = target.closest<HTMLElement>('[data-action="replace-local"]')
  if (replaceBtn) {
    e.stopPropagation()
    onReplaceLocal(replaceBtn.dataset.asset ?? '')
    return
  }
  const regenBtn = target.closest<HTMLElement>('[data-action="regen"]')
  if (regenBtn) {
    e.stopPropagation()
    onRegen(Number(regenBtn.dataset.index))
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
    <div ref="scrollRef" class="preview-pane__scroll">
      <div
        ref="paperRef"
        class="preview-pane__paper"
        :data-theme="settings.themeId"
        @click="onClick"
        v-html="previewHtml"
      />
    </div>
    <input
      ref="replaceInput"
      type="file"
      accept="image/*"
      hidden
      @change="onReplaceFile"
    />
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
  /* Don't stretch the paper to the viewport height — that clips the
     white background when article content is taller than the pane. */
  align-items: flex-start;
}
.preview-pane__paper {
  width: 100%;
  max-width: 680px;
  background: #fff;
  border-radius: var(--radius);
  padding: 32px 40px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  box-sizing: border-box;
}
</style>
