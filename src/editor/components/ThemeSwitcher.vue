<script setup lang="ts">
import { useSettingsStore } from '@/editor/stores/settings'
import { themes } from '@/editor/lib/themes'

const settings = useSettingsStore()

const emit = defineEmits<{ (e: 'close'): void }>()

function pick(id: string): void {
  settings.themeId = id
  emit('close')
}
</script>

<template>
  <div class="modal" @click.self="emit('close')">
    <div class="box">
      <h3>选择主题</h3>
      <ul class="list">
        <li v-for="t in themes" :key="t.id">
          <button
            class="item"
            :class="{ 'item--active': t.id === settings.themeId }"
            @click="pick(t.id)"
          >
            <span class="name">{{ t.name }}</span>
            <span v-if="t.id === settings.themeId" class="check">✓</span>
          </button>
        </li>
      </ul>
      <div class="footer">
        <button class="close" @click="emit('close')">关闭</button>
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
  padding: 20px 24px;
  min-width: 280px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.15);
}
h3 {
  margin: 0 0 12px;
}
.list {
  list-style: none;
  padding: 0;
  margin: 0 0 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 60vh;
  overflow-y: auto;
}
.item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--border);
  background: #fff;
  border-radius: 6px;
}
.item:hover {
  background: var(--bg-soft);
}
.item--active {
  border-color: var(--primary);
  background: #ecfdf5;
}
.name {
  font-size: 14px;
}
.check {
  color: var(--primary);
  font-weight: 600;
}
.footer {
  display: flex;
  justify-content: flex-end;
}
.close {
  border: 1px solid var(--border);
  background: #fff;
  padding: 6px 14px;
  border-radius: 6px;
}
.close:hover {
  background: var(--bg-soft);
}
</style>
