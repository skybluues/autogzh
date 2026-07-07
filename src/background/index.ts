/// <reference types="chrome" />

import type { MessageType, PublishPayload, PublishStatus } from '@/shared/messages'

const EDITOR_URL = chrome.runtime.getURL('src/editor/editor.html')

async function openEditor(): Promise<void> {
  const tabs = await chrome.tabs.query({ url: EDITOR_URL })
  const existing = tabs.find((t) => t.id != null)
  if (existing && existing.id != null) {
    await chrome.tabs.update(existing.id, { active: true })
    if (existing.windowId != null) {
      await chrome.windows.update(existing.windowId, { focused: true })
    }
    return
  }
  await chrome.tabs.create({ url: EDITOR_URL })
}

// In-flight publish payload, kept in the service worker for the short window
// between the editor requesting a publish and the content script asking for
// the data to fill.
let pendingPayload: PublishPayload | null = null
let publisherTabId: number | null = null

async function relayStatus(status: PublishStatus): Promise<void> {
  // Forward to any open editor tab.
  const tabs = await chrome.tabs.query({ url: EDITOR_URL })
  for (const tab of tabs) {
    if (tab.id != null) {
      chrome.tabs.sendMessage(tab.id, { type: 'publish-status', payload: status }).catch(() => {})
    }
  }
}

async function startPublish(payload: PublishPayload): Promise<void> {
  pendingPayload = payload
  // Open the 公众号 home; the content script takes over from there.
  const tab = await chrome.tabs.create({ url: 'https://mp.weixin.qq.com/' })
  publisherTabId = tab.id ?? null
}

chrome.action.onClicked.addListener(() => {
  openEditor().catch((err) => console.error('[autogzh] openEditor failed:', err))
})

chrome.runtime.onMessage.addListener((msg: MessageType, sender, sendResponse) => {
  if (msg?.type === 'open-editor') {
    openEditor()
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: String(err) }))
    return true
  }
  if (msg?.type === 'publish-start') {
    startPublish(msg.payload)
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: String(err) }))
    return true
  }
  if (msg?.type === 'mp-ready') {
    // Content script on mp.weixin.qq.com is asking for the fill payload.
    if (sender.tab?.id != null) publisherTabId = sender.tab.id
    sendResponse({ ok: true, type: 'fill-article', payload: pendingPayload })
    return false
  }
  if (msg?.type === 'publish-status') {
    relayStatus(msg.payload).catch(() => {})
    return false
  }
  return false
})

chrome.tabs.onRemoved.addListener((tabId) => {
  if (tabId === publisherTabId) {
    pendingPayload = null
    publisherTabId = null
  }
})
