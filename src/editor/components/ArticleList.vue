<script setup lang="ts">
import { useArticleStore } from '@/editor/stores/article'

const article = useArticleStore()

const emit = defineEmits<{ (e: 'close'): void }>()

function fmtTime(ts: number): string {
  const d = new Date(ts)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
</script>

<template>
  <div class="modal" @click.self="emit('close')">
    <div class="box">
      <div class="head">
        <h3>文章列表</h3>
        <button class="btn btn--primary btn-sm" @click="article.createArticle()">+ 新建</button>
      </div>
      <ul class="list">
        <li
          v-for="a in article.articleList"
          :key="a.id"
          :class="['item', { 'item--current': a.isCurrent }]"
          @click="article.switchArticle(a.id); emit('close')"
        >
          <div class="item__main">
            <div class="item__title">{{ a.title }}</div>
            <div class="item__meta">{{ fmtTime(a.updatedAt) }}</div>
          </div>
          <button
            class="item__del"
            title="删除"
            @click.stop="article.deleteArticle(a.id)"
          >
            ✕
          </button>
        </li>
      </ul>
      <div class="actions">
        <button class="btn" @click="emit('close')">关闭</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.modal {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}
.box {
  background: #fff;
  border-radius: var(--radius);
  padding: 20px 22px;
  width: 440px;
  max-width: calc(100vw - 32px);
  max-height: calc(100vh - 80px);
  overflow: auto;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.15);
}
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}
h3 {
  margin: 0;
}
.list {
  list-style: none;
  margin: 0 0 12px;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 6px;
  border: 1px solid var(--border);
  cursor: pointer;
}
.item:hover {
  background: var(--bg-soft);
}
.item--current {
  border-color: var(--primary);
  background: rgba(87, 107, 149, 0.08);
}
.item__main {
  flex: 1;
  min-width: 0;
}
.item__title {
  font-size: 14px;
  color: var(--text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.item__meta {
  font-size: 12px;
  color: var(--text-soft);
  margin-top: 2px;
}
.item__del {
  border: none;
  background: transparent;
  color: #9ca3af;
  font-size: 14px;
  padding: 2px 6px;
  border-radius: 4px;
}
.item__del:hover {
  background: #fef2f2;
  color: var(--danger);
}
.actions {
  display: flex;
  justify-content: flex-end;
}
.btn {
  border: 1px solid var(--border);
  background: #fff;
  padding: 6px 14px;
  border-radius: 6px;
  font-size: 13px;
}
.btn:hover {
  background: var(--bg-soft);
}
.btn--primary {
  background: var(--primary);
  color: #fff;
  border-color: var(--primary);
}
.btn--primary:hover {
  background: var(--primary-hover);
}
.btn-sm {
  padding: 4px 10px;
  font-size: 12px;
}
</style>
