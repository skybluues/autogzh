<script setup lang="ts">
import { computed, ref } from 'vue'
import { useArticleStore } from '@/editor/stores/article'

const article = useArticleStore()
const textareaRef = ref<HTMLTextAreaElement | null>(null)

const value = computed({
  get: () => article.content,
  set: (v: string) => article.setContent(v),
})

function onInput(e: Event): void {
  article.setContent((e.target as HTMLTextAreaElement).value)
}

defineExpose({
  get scrollEl() {
    return textareaRef.value
  },
})
</script>

<template>
  <section class="markdown-pane">
    <div class="markdown-pane__head">
      <span>Markdown</span>
    </div>
    <textarea
      ref="textareaRef"
      class="markdown-pane__textarea"
      :value="value"
      spellcheck="false"
      placeholder="在此输入 Markdown..."
      @input="onInput"
    />
  </section>
</template>

<style scoped>
.markdown-pane {
  display: flex;
  flex-direction: column;
  flex: 1 1 0;
  min-width: 0;
  background: #fff;
}
.markdown-pane__head {
  padding: 8px 16px;
  font-size: 12px;
  color: var(--text-soft);
  border-bottom: 1px solid var(--border);
  background: var(--bg-soft);
}
.markdown-pane__textarea {
  flex: 1;
  border: none;
  outline: none;
  resize: none;
  padding: 16px 20px;
  font-family: 'JetBrains Mono', 'Fira Code', Consolas, 'Courier New', monospace;
  font-size: 14px;
  line-height: 1.7;
  color: var(--text);
  background: transparent;
  tab-size: 2;
}
</style>
