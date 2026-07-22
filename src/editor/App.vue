<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import SideToolbar from './components/SideToolbar.vue'
import MarkdownPane from './components/MarkdownPane.vue'
import PreviewPane from './components/PreviewPane.vue'
import StatusBar from './components/StatusBar.vue'
import ThemeSwitcher from './components/ThemeSwitcher.vue'
import SettingsPanel from './components/SettingsPanel.vue'
import PublishDialog from './components/PublishDialog.vue'
import ArticleList from './components/ArticleList.vue'
import type { MessageType } from '@/shared/messages'
import { useArticleStore } from '@/editor/stores/article'
import { useLocalFsStore } from '@/editor/stores/localfs'
import { scrollElFrom, useSyncScroll } from './lib/sync-scroll'

const showSettings = ref(false)
const showPublish = ref(false)
const showThemes = ref(false)
const showArticles = ref(false)

const connected = ref(false)
const accountName = ref<string | undefined>(undefined)

const article = useArticleStore()
const localFs = useLocalFsStore()

const markdownPaneRef = ref<{ scrollEl?: HTMLElement | null } | null>(null)
const previewPaneRef = ref<{ scrollEl?: HTMLElement | null } | null>(null)
useSyncScroll(scrollElFrom(markdownPaneRef), scrollElFrom(previewPaneRef))

let autoSaveTimer: ReturnType<typeof setTimeout> | null = null

function scheduleAutoSave(): void {
  if (!localFs.autoSave || !localFs.dirHandle) return
  if (autoSaveTimer) clearTimeout(autoSaveTimer)
  autoSaveTimer = setTimeout(() => {
    void localFs.saveNow()
  }, 800)
}

function onMessage(msg: MessageType) {
  if (msg.type === 'publish-status') {
    // Any status from the content script means we reached mp.weixin.qq.com.
    connected.value = true
  }
}

onMounted(() => {
  chrome.runtime?.onMessage?.addListener(onMessage)
  void article.init().then(() => void localFs.init())
  watch(
    () => [article.content, article.assets, article.aiImages] as const,
    () => scheduleAutoSave(),
    { deep: true },
  )
  // Re-evaluate auto-save eligibility when switching articles.
  watch(
    () => article.currentId,
    () => {
      void localFs.ensureCurrentHandleLoaded()
    },
  )
})
onUnmounted(() => {
  chrome.runtime?.onMessage?.removeListener(onMessage)
  if (autoSaveTimer) clearTimeout(autoSaveTimer)
})

function onSaveLocal(): void {
  void localFs.saveNow().then((ok) => {
    if (!ok && localFs.lastError) {
      alert(`保存失败：${localFs.lastError}`)
    }
  })
}
</script>

<template>
  <div class="layout">
    <SideToolbar
      @open-settings="showSettings = true"
      @open-publish="showPublish = true"
      @open-themes="showThemes = true"
      @open-articles="showArticles = true"
      @save-local="onSaveLocal"
    />
    <div class="layout__main">
      <div class="layout__split">
        <MarkdownPane ref="markdownPaneRef" />
        <div class="layout__divider" />
        <PreviewPane ref="previewPaneRef" />
      </div>
      <StatusBar :connected="connected" :account-name="accountName" />
    </div>

    <ThemeSwitcher v-if="showThemes" @close="showThemes = false" />
    <SettingsPanel v-if="showSettings" @close="showSettings = false" />
    <PublishDialog v-if="showPublish" @close="showPublish = false" />
    <ArticleList v-if="showArticles" @close="showArticles = false" />
  </div>
</template>

<style scoped>
.layout {
  display: flex;
  height: 100vh;
  overflow: hidden;
}
.layout__main {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.layout__split {
  flex: 1;
  display: flex;
  min-height: 0;
}
.layout__divider {
  width: 1px;
  background: var(--border);
  flex-shrink: 0;
}
.modal {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}
.modal__box {
  background: #fff;
  border-radius: var(--radius);
  padding: 24px 28px;
  min-width: 320px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.15);
}
.modal__box h3 {
  margin: 0 0 8px;
}
.modal__hint {
  color: var(--text-soft);
  margin: 0 0 20px;
}
.modal__close {
  border: 1px solid var(--border);
  background: #fff;
  padding: 6px 14px;
  border-radius: 6px;
}
.modal__close:hover {
  background: var(--bg-soft);
}
</style>
