<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useArticleStore } from '@/editor/stores/article'
import { useSettingsStore } from '@/editor/stores/settings'
import { getTheme } from '@/editor/lib/themes'
import { exportHtml } from '@/editor/lib/export'
import type { MessageType, PublishStage } from '@/shared/messages'

const article = useArticleStore()
const settings = useSettingsStore()

const emit = defineEmits<{ (e: 'close'): void }>()

const title = ref('')
const author = ref('')
const digest = ref('')
const stage = ref<PublishStage | null>(null)
const statusMsg = ref('')
const copied = ref(false)
const exporting = ref(false)
/** Cover image dataURL. Defaults to the article's first image; user can
 *  override by picking a local file. Empty string = no cover. */
const coverDataUrl = ref('')

function deriveTitle(): string {
  const m = /^\s*#\s+(.+)$/m.exec(article.content)
  return m ? m[1].trim() : ''
}

async function buildExportHtml(): Promise<string> {
  return exportHtml(article.content, {
    theme: getTheme(settings.themeId),
    aiImages: article.exportAiImages(),
    assets: article.assets,
  })
}

/** First article image for cover default. */
function firstMarkerImage(): string | undefined {
  return article.firstImageDataUrl()
}

function onCoverFile(e: Event): void {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    coverDataUrl.value = typeof reader.result === 'string' ? reader.result : ''
  }
  reader.readAsDataURL(file)
}

function onMessage(msg: MessageType) {
  if (msg.type === 'publish-status') {
    stage.value = msg.payload.stage
    statusMsg.value = msg.payload.message ?? ''
  }
}

onMounted(() => {
  title.value = deriveTitle()
  author.value = article.meta.author
  digest.value = article.meta.digest
  coverDataUrl.value = firstMarkerImage() ?? ''
  chrome.runtime?.onMessage?.addListener(onMessage)
})

onUnmounted(() => {
  chrome.runtime?.onMessage?.removeListener(onMessage)
})

const stageLabel: Record<PublishStage, string> = {
  navigating: '正在打开公众号后台…',
  'waiting-editor': '等待编辑器加载…',
  'filling-title': '填入标题…',
  'filling-body': '填入正文…',
  'filling-meta': '填入作者/摘要…',
  'uploading-cover': '正在上传封面…',
  'ready-to-publish': '已填入标题、正文、作者、摘要、封面。请确认后点击"发布"。',
  error: '出错：' + statusMsg.value,
}

async function doPublish(): Promise<void> {
  if (exporting.value) return
  exporting.value = true
  stage.value = 'navigating'
  statusMsg.value = ''
  article.setMeta({ title: title.value, author: author.value, digest: digest.value })
  try {
    const html = await buildExportHtml()
    const payload = {
      title: title.value,
      author: author.value,
      digest: digest.value,
      html,
      coverDataUrl: coverDataUrl.value || undefined,
    }
    chrome.runtime?.sendMessage?.({ type: 'publish-start', payload } satisfies MessageType, (resp) => {
      if (!resp?.ok) {
        stage.value = 'error'
        statusMsg.value = resp?.error ?? '无法启动发布流程'
      }
    })
  } catch (e) {
    stage.value = 'error'
    statusMsg.value = e instanceof Error ? e.message : '导出 HTML 失败'
  } finally {
    exporting.value = false
  }
}

async function copyHtml(): Promise<void> {
  if (exporting.value) return
  exporting.value = true
  try {
    const html = await buildExportHtml()
    await navigator.clipboard.writeText(html)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  } catch {
    statusMsg.value = '复制失败，请手动选择并复制。'
  } finally {
    exporting.value = false
  }
}
</script>

<template>
  <div class="modal" @click.self="emit('close')">
    <div class="box">
      <h3>一键发布到公众号</h3>

      <div class="field">
        <label>标题</label>
        <input v-model="title" type="text" placeholder="文章标题" />
      </div>
      <div class="field">
        <label>作者</label>
        <input v-model="author" type="text" placeholder="作者名（可选）" />
      </div>
      <div class="field">
        <label>摘要</label>
        <textarea v-model="digest" rows="2" placeholder="一句话摘要（可选）" />
      </div>

      <div class="field">
        <label>封面</label>
        <div class="cover">
          <img v-if="coverDataUrl" class="cover__img" :src="coverDataUrl" alt="封面预览" />
          <div v-else class="cover__empty">未选择</div>
          <div class="cover__ops">
            <label class="btn btn-sm">
              选择图片…
              <input type="file" accept="image/*" hidden @change="onCoverFile" />
            </label>
          </div>
        </div>
        <p class="tip">默认使用文章第一张配图；如需更换，点「选择图片」上传。</p>
      </div>

      <div v-if="stage" class="status" :class="{ 'status--err': stage === 'error' }">
        <span>{{ stageLabel[stage] }}</span>
        <span v-if="statusMsg && stage === 'error'" class="status__msg">{{ statusMsg }}</span>
      </div>

      <div class="actions">
        <button class="btn" :disabled="exporting" @click="copyHtml">
          {{ copied ? '已复制 ✓' : exporting ? '渲染中…' : '复制富文本 HTML' }}
        </button>
        <button class="btn" @click="emit('close')">取消</button>
        <button class="btn btn--primary" :disabled="exporting" @click="doPublish">
          {{ exporting ? '渲染中…' : '开始发布' }}
        </button>
      </div>
      <p class="tip">
        自动填入标题、正文、作者、摘要，并按所选封面设置后，会在公众号页面停下；请确认无误后点击"发布"。若自动填入失败，可点"复制富文本 HTML"手动粘贴。
      </p>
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
  padding: 24px 28px;
  width: 520px;
  max-width: calc(100vw - 32px);
  max-height: calc(100vh - 64px);
  overflow: auto;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.15);
}
h3 {
  margin: 0 0 16px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 14px;
}
label {
  font-size: 13px;
  color: var(--text-soft);
}
input,
textarea {
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: 6px;
  font-size: 14px;
  font-family: inherit;
  background: #fff;
}
input:focus,
textarea:focus {
  outline: none;
  border-color: var(--primary);
}
.cover {
  display: flex;
  align-items: center;
  gap: 12px;
}
.cover__img {
  width: 96px;
  height: 64px;
  object-fit: cover;
  border-radius: 6px;
  border: 1px solid var(--border);
}
.cover__empty {
  width: 96px;
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg-soft);
  border-radius: 6px;
  color: var(--text-soft);
  font-size: 12px;
}
.cover__ops {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.btn-sm {
  padding: 5px 10px;
  font-size: 12px;
  cursor: pointer;
}
.tip {
  font-size: 12px;
  color: var(--text-soft);
  margin: 4px 0 0;
}
.status {
  margin: 6px 0 12px;
  padding: 10px 12px;
  background: #ecfdf5;
  border: 1px solid #a7f3d0;
  border-radius: 6px;
  font-size: 13px;
  color: #065f46;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.status--err {
  background: #fef2f2;
  border-color: #fecaca;
  color: #991b1b;
}
.status__msg {
  font-size: 12px;
}
.actions {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
  margin-top: 8px;
}
.btn {
  border: 1px solid var(--border);
  background: #fff;
  padding: 8px 16px;
  border-radius: 6px;
  font-size: 14px;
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
</style>
