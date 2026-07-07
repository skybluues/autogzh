import { defineManifest } from '@crxjs/vite-plugin'
import pkg from '../package.json'

export default defineManifest({
  manifest_version: 3,
  name: '公众号渲染发布助手',
  version: pkg.version,
  description: pkg.description,
  action: {
    default_title: '打开公众号渲染发布助手',
  },
  background: {
    service_worker: 'src/background/index.ts',
    type: 'module',
  },
  content_scripts: [
    {
      matches: ['https://mp.weixin.qq.com/*'],
      js: ['src/content/publish.content.ts'],
      css: ['src/content/publish.style.css'],
      run_at: 'document_idle',
    },
  ],
  permissions: ['storage', 'tabs', 'declarativeNetRequest'],
  host_permissions: [
    'https://mp.weixin.qq.com/*',
    'https://image.pollinations.ai/*',
    'https://gen.pollinations.ai/*',
  ],
  declarative_net_request: {
    rule_resources: [
      {
        id: 'pollinations_rules',
        enabled: true,
        path: 'src/rules/pollinations.json',
      },
    ],
  },
  options_ui: {
    page: 'src/editor/editor.html',
    open_in_tab: true,
  },
  chrome_url_overrides: {},
  icons: {
    '16': 'icons/icon-16.png',
    '32': 'icons/icon-32.png',
    '48': 'icons/icon-48.png',
    '128': 'icons/icon-128.png',
  },
})
