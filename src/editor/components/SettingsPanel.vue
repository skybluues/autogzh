<script setup lang="ts">
import { ref } from 'vue'
import { useSettingsStore } from '@/editor/stores/settings'
import { useLocalFsStore } from '@/editor/stores/localfs'
import { generateImage } from '@/editor/lib/ai-image'

const settings = useSettingsStore()
const localFs = useLocalFsStore()

const emit = defineEmits<{ (e: 'close'): void }>()

const models = [
  { id: 'flux', label: 'flux（默认，均衡）' },
  { id: 'turbo', label: 'turbo（快速）' },
  { id: 'gptimage', label: 'gptimage（GPT 风，高质量）' },
  { id: 'seedream', label: 'seedream（字节 Seedream）' },
  { id: 'nanobanana', label: 'nanobanana（Google Nano Banana）' },
  { id: 'kontext', label: 'kontext' },
  { id: 'qwen-image', label: 'qwen-image（通义）' },
  { id: 'wan-image', label: 'wan-image（万相）' },
]

const testing = ref(false)
const testResult = ref<{ ok: boolean; message: string } | null>(null)

async function testConnection(): Promise<void> {
  testResult.value = null
  testing.value = true
  try {
    await generateImage(settings.snapshot(), {
      prompt: '一只可爱的橙色小猫，简约插画',
      size: '1024x1024',
    })
    testResult.value = { ok: true, message: '连接成功，已生成测试图片。' }
  } catch (e) {
    testResult.value = {
      ok: false,
      message: e instanceof Error ? e.message : String(e),
    }
  } finally {
    testing.value = false
  }
}

async function chooseDir(): Promise<void> {
  try {
    await localFs.chooseDirectory()
  } catch (e) {
    alert(e instanceof Error ? e.message : String(e))
  }
}
</script>

<template>
  <div class="modal" @click.self="emit('close')">
    <div class="box">
      <h3>设置 · AI 配图</h3>
      <p class="intro">
        配图由 <a href="https://pollinations.ai" target="_blank">pollinations.ai</a> 提供，免费、匿名可用，无需 API Key。
      </p>

      <div class="field">
        <label>API Key（可选）</label>
        <input
          type="password"
          v-model="settings.pollApiKey"
          placeholder="留空 = 免费匿名生成（默认即可用）"
          autocomplete="off"
        />
        <p class="tip">
          默认匿名通道即可免费生成。若想用 gptimage 等高级模型或避开限流，可到
          <a href="https://enter.pollinations.ai" target="_blank">enter.pollinations.ai</a>
          免费申请 Key 后填入。
        </p>
      </div>

      <div class="field">
        <label>模型</label>
        <select v-model="settings.pollModel">
          <option v-for="m in models" :key="m.id" :value="m.id">{{ m.label }}</option>
        </select>
      </div>

      <div class="field">
        <label>图片尺寸</label>
        <input type="text" v-model="settings.imageSize" placeholder="1024x1024" />
        <p class="tip">格式 宽x高，如 1024x1024 / 1280x720。</p>
      </div>

      <div class="checks">
        <label class="check">
          <input type="checkbox" v-model="settings.pollNologo" />
          <span>去除水印（nologo，需账号生效，免费账号会被忽略）</span>
        </label>
        <label class="check">
          <input type="checkbox" v-model="settings.pollEnhance" />
          <span>AI 增强提示词（enhance，自动扩写为更详细的描述）</span>
        </label>
      </div>

      <hr class="sep" />

      <h4>本地保存</h4>
      <div class="field">
        <label>目标文件夹</label>
        <div class="dir-row">
          <span class="dir-name">{{ localFs.dirName || '未选择' }}</span>
          <button class="btn btn-sm" @click="chooseDir">选择…</button>
          <button
            v-if="localFs.dirHandle"
            class="btn btn-sm"
            @click="localFs.detachDirectory"
          >
            解除
          </button>
        </div>
        <p class="tip">
          选定后，工具栏「💾」会在该目录下按文章标题建子文件夹，写入 <code>&lt;标题&gt;/&lt;标题&gt;.md</code> 和配图 <code>1.jpg</code>、<code>2.jpg</code>…（标题中的空格自动转为下划线）。仅 Chrome/Edge 支持。
        </p>
      </div>

      <div class="checks">
        <label class="check">
          <input type="checkbox" v-model="localFs.autoSave" :disabled="!localFs.dirHandle" />
          <span>内容变更时自动保存到该目录（防抖 0.8s）</span>
        </label>
      </div>

      <div class="actions">
        <button class="btn" :disabled="testing" @click="testConnection">
          {{ testing ? '测试中…（最长 90s）' : '测试生成' }}
        </button>
        <button class="btn btn--primary" @click="emit('close')">完成</button>
      </div>
      <p v-if="testResult" :class="['result', testResult.ok ? 'result--ok' : 'result--err']">
        {{ testResult.message }}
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
  width: 460px;
  max-width: calc(100vw - 32px);
  max-height: calc(100vh - 64px);
  overflow: auto;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.15);
}
h3 {
  margin: 0 0 6px;
}
.intro {
  margin: 0 0 16px;
  font-size: 13px;
  color: var(--text-soft);
}
.intro a {
  color: #576b95;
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
select {
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: 6px;
  font-size: 14px;
  font-family: inherit;
  background: #fff;
}
input:focus,
select:focus {
  outline: none;
  border-color: var(--primary);
}
.tip {
  font-size: 12px;
  color: var(--text-soft);
  margin: 4px 0 0;
}
.checks {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 16px;
}
.check {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 13px;
  color: var(--text);
}
.check input {
  margin-top: 2px;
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
.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.btn--primary {
  background: var(--primary);
  color: #fff;
  border-color: var(--primary);
}
.btn--primary:hover {
  background: var(--primary-hover);
}
.result {
  margin: 10px 0 0;
  font-size: 13px;
}
.result--ok {
  color: var(--primary);
}
.result--err {
  color: var(--danger);
}
.sep {
  border: none;
  border-top: 1px solid var(--border);
  margin: 18px 0 12px;
}
h4 {
  margin: 0 0 10px;
  font-size: 14px;
}
.dir-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.dir-name {
  flex: 1;
  font-size: 13px;
  color: var(--text);
  padding: 6px 8px;
  background: var(--bg-soft);
  border-radius: 6px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.btn-sm {
  padding: 5px 10px;
  font-size: 12px;
}
code {
  background: var(--bg-soft);
  padding: 1px 4px;
  border-radius: 3px;
  font-size: 12px;
}
</style>
