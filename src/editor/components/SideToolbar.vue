<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useArticleStore } from '@/editor/stores/article'
import { caretViewOffset, scrollToCaretOffset } from '@/editor/lib/textarea-caret'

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
const localImageInput = ref<HTMLInputElement | null>(null)
const tableWrap = ref<HTMLElement | null>(null)
const tablePickerOpen = ref(false)
const tableHover = ref({ rows: 3, cols: 3 })

const TABLE_MAX_ROWS = 6
const TABLE_MAX_COLS = 6

function selectionRange(): { start: number; end: number; textarea: HTMLTextAreaElement | null } {
  const textarea = document.querySelector<HTMLTextAreaElement>('.markdown-pane__textarea')
  if (!textarea) {
    return { start: article.content.length, end: article.content.length, textarea: null }
  }
  return { start: textarea.selectionStart, end: textarea.selectionEnd, textarea }
}

/**
 * After toolbar inserts, keep the caret at the same visual place in the viewport
 * (i.e. stay on the insertion line — don't jump to top/middle).
 */
function restoreCaret(
  textarea: HTMLTextAreaElement | null,
  start: number,
  end = start,
  viewOffset?: number,
): void {
  if (!textarea) return
  const offset =
    viewOffset ?? caretViewOffset(textarea, textarea.selectionStart ?? start)
  const left = textarea.scrollLeft
  const apply = () => {
    textarea.focus({ preventScroll: true })
    textarea.setSelectionRange(start, end)
    scrollToCaretOffset(textarea, start, offset)
    textarea.scrollLeft = left
  }
  // Vue :value rewrite + preview hydrate/sync-scroll race across a few frames.
  requestAnimationFrame(() => {
    apply()
    requestAnimationFrame(apply)
    window.setTimeout(apply, 40)
    window.setTimeout(apply, 120)
  })
}

function insertMarker(): void {
  const { start, end, textarea } = selectionRange()
  const viewOffset = textarea ? caretViewOffset(textarea, start) : 0
  const { caret } = article.insertAiMarker({ start, end, prompt: '' })
  restoreCaret(textarea, caret, caret, viewOffset)
  emit('insert-marker')
}

/** Build a GFM markdown table. `totalRows` includes the header row. */
function buildMarkdownTable(totalRows: number, cols: number): string {
  const bodyRows = Math.max(0, totalRows - 1)
  const header = Array.from({ length: cols }, (_, i) => `列${i + 1}`)
  const sep = Array.from({ length: cols }, () => '---')
  const empty = Array.from({ length: cols }, () => '  ')
  const lines = [
    `| ${header.join(' | ')} |`,
    `| ${sep.join(' | ')} |`,
    ...Array.from({ length: bodyRows }, () => `| ${empty.join(' | ')} |`),
  ]
  return lines.join('\n')
}

/** Ensure the inserted block sits on its own lines so markdown-it parses it. */
function wrapAsBlock(before: string, block: string, after: string): { text: string; blockStart: number } {
  let prefix = ''
  let suffix = ''
  if (before.length > 0 && !before.endsWith('\n')) prefix = '\n\n'
  else if (before.length > 0 && !before.endsWith('\n\n')) prefix = '\n'
  if (after.length > 0 && !after.startsWith('\n')) suffix = '\n\n'
  else if (after.length > 0 && !after.startsWith('\n\n')) suffix = '\n'
  const text = prefix + block + suffix
  return { text, blockStart: before.length + prefix.length }
}

function toggleTablePicker(): void {
  tablePickerOpen.value = !tablePickerOpen.value
  if (tablePickerOpen.value) tableHover.value = { rows: 3, cols: 3 }
}

function onTableCellEnter(rows: number, cols: number): void {
  tableHover.value = { rows, cols }
}

function insertTable(totalRows: number, cols: number): void {
  const { start, end, textarea } = selectionRange()
  const viewOffset = textarea ? caretViewOffset(textarea, start) : 0
  const before = article.content.slice(0, start)
  const after = article.content.slice(end)
  const table = buildMarkdownTable(totalRows, cols)
  const { text, blockStart } = wrapAsBlock(before, table, after)
  article.setContent(before + text + after)

  // Select first header cell text ("列1") for immediate editing.
  const label = '列1'
  const labelAt = table.indexOf(label)
  const selStart = blockStart + (labelAt >= 0 ? labelAt : 2)
  const selEnd = labelAt >= 0 ? selStart + label.length : selStart
  restoreCaret(textarea, selStart, selEnd, viewOffset)
  tablePickerOpen.value = false
}

const MERMAID_TEMPLATE = [
  '```mermaid',
  'flowchart TD',
  '  A[开始] --> B{判断}',
  '  B -->|是| C[处理]',
  '  B -->|否| D[结束]',
  '  C --> D',
  '```',
].join('\n')

function insertMermaid(): void {
  const { start, end, textarea } = selectionRange()
  const viewOffset = textarea ? caretViewOffset(textarea, start) : 0
  const before = article.content.slice(0, start)
  const after = article.content.slice(end)
  const { text, blockStart } = wrapAsBlock(before, MERMAID_TEMPLATE, after)
  article.setContent(before + text + after)
  // Place caret inside the diagram body (after "flowchart TD\n").
  const inner = MERMAID_TEMPLATE.indexOf('flowchart TD')
  const pos = blockStart + (inner >= 0 ? inner : 0)
  restoreCaret(textarea, pos, pos, viewOffset)
}

function onDocClick(e: MouseEvent): void {
  if (!tablePickerOpen.value) return
  const t = e.target as Node
  if (tableWrap.value && !tableWrap.value.contains(t)) {
    tablePickerOpen.value = false
  }
}

onMounted(() => document.addEventListener('click', onDocClick))
onUnmounted(() => document.removeEventListener('click', onDocClick))

function triggerImport(): void {
  importInput.value?.click()
}

function triggerLocalImage(): void {
  localImageInput.value?.click()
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

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error ?? new Error('读取图片失败'))
    reader.readAsDataURL(file)
  })
}

async function onLocalImageFile(e: Event): Promise<void> {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  try {
    const dataUrl = await readAsDataUrl(file)
    const { start, end, textarea } = selectionRange()
    const viewOffset = textarea ? caretViewOffset(textarea, start) : 0
    const fileName = article.insertLocalImage({
      start,
      end,
      dataUrl,
      preferredName: file.name,
    })
    const caret = start + `![${fileName.replace(/\.[^.]+$/, '')}](${fileName})`.length
    restoreCaret(textarea, caret, caret, viewOffset)
    emit('insert-marker')
  } catch {
    // ignore read errors
  } finally {
    input.value = ''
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
      title="插入 AI 配图标记 [AI配图](提示词)"
      @click="insertMarker"
    >
      🖼️
    </button>
    <button
      class="side-toolbar__btn"
      title="插入本地图片（按文件名保存，最长 20 字）"
      @click="triggerLocalImage"
    >
      📁
    </button>
    <button
      class="side-toolbar__btn"
      title="插入 Mermaid 图"
      @click="insertMermaid"
    >
      〰
    </button>
    <div ref="tableWrap" class="side-toolbar__table-wrap">
      <button
        class="side-toolbar__btn"
        title="插入表格"
        :aria-expanded="tablePickerOpen"
        @click.stop="toggleTablePicker"
      >
        ▦
      </button>
      <div
        v-if="tablePickerOpen"
        class="side-toolbar__table-picker"
        role="dialog"
        aria-label="选择表格大小"
        @click.stop
      >
        <div class="side-toolbar__table-label">
          {{ tableHover.cols }} × {{ tableHover.rows }} 表格
        </div>
        <div
          class="side-toolbar__table-grid"
          :style="{
            gridTemplateColumns: `repeat(${TABLE_MAX_COLS}, 14px)`,
            gridTemplateRows: `repeat(${TABLE_MAX_ROWS}, 14px)`,
          }"
        >
          <button
            v-for="idx in TABLE_MAX_ROWS * TABLE_MAX_COLS"
            :key="idx"
            type="button"
            class="side-toolbar__table-cell"
            :class="{
              'is-active':
                Math.ceil(idx / TABLE_MAX_COLS) <= tableHover.rows &&
                ((idx - 1) % TABLE_MAX_COLS) + 1 <= tableHover.cols,
            }"
            :aria-label="`${((idx - 1) % TABLE_MAX_COLS) + 1} 列 ${Math.ceil(idx / TABLE_MAX_COLS)} 行`"
            @mouseenter="
              onTableCellEnter(
                Math.ceil(idx / TABLE_MAX_COLS),
                ((idx - 1) % TABLE_MAX_COLS) + 1,
              )
            "
            @click="
              insertTable(
                Math.ceil(idx / TABLE_MAX_COLS),
                ((idx - 1) % TABLE_MAX_COLS) + 1,
              )
            "
          />
        </div>
        <div class="side-toolbar__table-hint">行数含表头</div>
      </div>
    </div>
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
    <input
      ref="localImageInput"
      type="file"
      accept="image/*"
      hidden
      @change="onLocalImageFile"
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
.side-toolbar__table-wrap {
  position: relative;
}
.side-toolbar__table-picker {
  position: absolute;
  left: calc(100% + 8px);
  top: 0;
  z-index: 40;
  padding: 10px;
  background: #fff;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
  white-space: nowrap;
}
.side-toolbar__table-label {
  font-size: 12px;
  color: var(--text);
  margin-bottom: 8px;
  text-align: center;
}
.side-toolbar__table-grid {
  display: grid;
  gap: 3px;
}
.side-toolbar__table-cell {
  width: 14px;
  height: 14px;
  padding: 0;
  border: 1px solid #d1d5db;
  border-radius: 2px;
  background: #fff;
  cursor: pointer;
}
.side-toolbar__table-cell.is-active {
  background: color-mix(in srgb, var(--primary) 22%, #fff);
  border-color: var(--primary);
}
.side-toolbar__table-hint {
  margin-top: 6px;
  font-size: 11px;
  color: var(--text-soft);
  text-align: center;
}
</style>
