<script setup lang="ts">
import { ref } from 'vue'
import { useArticleStore } from '@/editor/stores/article'

const article = useArticleStore()

const emit = defineEmits<{
  (e: 'open-settings'): void
  (e: 'open-publish'): void
  (e: 'open-themes'): void
  (e: 'open-articles'): void
  (e: 'insert-marker'): void
  (e: 'save-local'): void
}>()

const importInput = ref<HTMLInputElement | null>(null)

function insertMarker(): void {
  const textarea = document.querySelector<HTMLTextAreaElement>('.markdown-pane__textarea')
  if (!textarea) {
    article.content += '\n[此处配图]\n'
    return
  }
  const start = textarea.selectionStart
  const end = textarea.selectionEnd
  const before = article.content.slice(0, start)
  const after = article.content.slice(end)
  const insert = '[此处配图]'
  article.setContent(before + insert + after)
  requestAnimationFrame(() => {
    textarea.focus()
    const pos = start + insert.length
    textarea.setSelectionRange(pos, pos)
  })
  emit('insert-marker')
}

function triggerImport(): void {
  importInput.value?.click()
}

async function onImportFile(e: Event): Promise<void> {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  try {
    const text = await file.text()
    article.importArticle(text)
  } catch {
    // ignore read errors
  } finally {
    input.value = '' // allow re-importing the same file
  }
}
</script>

<template>
  <aside class="side-toolbar" aria-label="工具栏">
    <button
      class="side-toolbar__btn"
      title="文章列表"
      @click="emit('open-articles')"
    >
      📋
    </button>
    <button
      class="side-toolbar__btn"
      title="从本地导入 Markdown 文件"
      @click="triggerImport"
    >
      📥
    </button>
    <button
      class="side-toolbar__btn"
      title="插入配图标记 [此处配图]"
      @click="insertMarker"
    >
      🖼️
    </button>
    <button
      class="side-toolbar__btn"
      title="切换主题"
      @click="emit('open-themes')"
    >
      🎨
    </button>
    <button
      class="side-toolbar__btn"
      title="设置"
      @click="emit('open-settings')"
    >
      ⚙️
    </button>
    <button
      class="side-toolbar__btn"
      title="保存到本地文件夹"
      @click="emit('save-local')"
    >
      💾
    </button>
    <div class="side-toolbar__spacer" />
    <button
      class="side-toolbar__btn side-toolbar__btn--primary"
      title="一键发布"
      @click="emit('open-publish')"
    >
      📤
    </button>
    <input
      ref="importInput"
      type="file"
      accept=".md,.markdown,text/markdown,text/plain"
      hidden
      @change="onImportFile"
    />
  </aside>
</template>

<style scoped>
.side-toolbar {
  width: var(--toolbar-w);
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 12px 0;
  background: #fff;
  border-right: 1px solid var(--border);
}
.side-toolbar__btn {
  width: 40px;
  height: 40px;
  border: none;
  background: transparent;
  border-radius: var(--radius);
  font-size: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.15s, transform 0.05s;
}
.side-toolbar__btn:hover {
  background: var(--bg-soft);
}
.side-toolbar__btn:active {
  transform: scale(0.95);
}
.side-toolbar__btn--primary {
  background: var(--primary);
  color: #fff;
}
.side-toolbar__btn--primary:hover {
  background: var(--primary-hover);
}
.side-toolbar__spacer {
  flex: 1;
}
</style>
