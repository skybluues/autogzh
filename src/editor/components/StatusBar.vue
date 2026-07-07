<script setup lang="ts">
import { computed } from 'vue'
import { useArticleStore } from '@/editor/stores/article'

const article = useArticleStore()

defineProps<{
  connected: boolean
  accountName?: string
}>()

const currentTitle = computed(() => {
  const list = article.articleList
  return list.find((a) => a.isCurrent)?.title ?? '未命名文章'
})
</script>

<template>
  <footer class="status-bar">
    <span class="status-bar__item">{{ currentTitle }}</span>
    <span class="status-bar__sep">·</span>
    <span class="status-bar__item">字数 {{ article.wordCount }}</span>
    <span class="status-bar__sep">·</span>
    <span class="status-bar__item">
      <span
        class="status-bar__dot"
        :class="{ 'status-bar__dot--on': connected }"
      />
      {{ connected ? `已连接公众号：${accountName ?? ''}` : '公众号未连接' }}
    </span>
    <span class="status-bar__spacer" />
    <span class="status-bar__item status-bar__item--muted">已自动保存</span>
  </footer>
</template>

<style scoped>
.status-bar {
  height: 28px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 16px;
  font-size: 12px;
  color: var(--text-soft);
  background: #fff;
  border-top: 1px solid var(--border);
}
.status-bar__item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.status-bar__item--muted {
  color: #9ca3af;
}
.status-bar__sep {
  color: #d1d5db;
}
.status-bar__spacer {
  flex: 1;
}
.status-bar__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #d1d5db;
}
.status-bar__dot--on {
  background: var(--primary);
}
</style>
