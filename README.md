# 公众号渲染发布助手

一款 Chrome 插件，集成 Markdown 编辑、公众号样式渲染、AI 配图、一键发布。在 [md.doocs.org](https://md.doocs.org/) 的渲染思路基础上，新增 `[AI配图](提示词)` 标记、本地命名配图和浏览器自动化一键发布。

## 功能

- **Markdown 编辑 + 公众号样式渲染**：左右分栏实时预览，多套主题（微信绿 / 雅黑简约 / 经典藏青）。
- **AI 配图**：在文中插入 `[AI配图](提示词)`，点击预览区标记即可生成配图并内联渲染；支持重新生成换一张。
  - 多供应商：智谱 CogView、通义万相、OpenAI DALL·E、自定义接口。
- **本地图片**：工具栏插入后按文件显示名写入 Markdown（过长取前 20 字），例如 `![风景](风景.jpg)`，与 AI 配图语法区分。
- **一键发布**：自动填入标题/作者/摘要/正文/封面到 mp.weixin.qq.com 图文编辑器，**停在发布页由你确认后点击"发布"**。
  - 兼容个人订阅号，无需开发者资质。
  - 自动填入失败时，可点"复制富文本 HTML"手动粘贴兜底。

## 安装（开发模式）

1. `npm install`
2. `npm run build`（产出 `dist/`）
3. 打开 Chrome → `chrome://extensions` → 开启"开发者模式" → "加载已解压的扩展程序" → 选择 `dist/` 目录。
4. 点击工具栏图标，在独立标签页中打开编辑器。

开发调试：`npm run dev` 启动 Vite + CRXJS HMR，按提示加载带 HMR 的扩展。

## 使用

1. 在左侧 Markdown 区写文章：AI 配图用 `[AI配图](提示词)`，本地图用工具栏插入（按文件名，过长取前 20 字）。
2. 点击预览区中的 AI 标记生成配图（首次需在"设置"中配置 AI 供应商与 API Key）。
3. 顶部左侧工具栏：🖼️ 插入 AI 配图 / 📷 插入本地图片 / 🎨 切换主题 / ⚙️ 设置 / 📤 一键发布。
4. 点 📤 打开发布弹窗，确认标题/作者/摘要/封面后点"开始发布"。
5. 插件自动打开公众号后台并填入内容，**最终由你点击公众号页面的"发布"按钮**。

## AI 配图

配图由 [pollinations.ai](https://pollinations.ai) 提供，免费。

- 在文中插入 `[AI配图](日落海滩)`（提示词可留空），点击预览区标记即可生成；已生成图片悬停后可「换一张」重新生成。
- 本地图片与 AI 配图语法分开：本地为 `![文件名](文件名.ext)`（显示名最长 20 字），AI 为 `[AI配图](提示词)`；保存到文件夹时 AI 图也按提示词前 20 字命名。
- 模型可选：flux / turbo / gptimage / seedream / nanobanana / kontext / qwen-image / wan-image 等。
- **API Key（可选，强烈推荐）**：免费匿名端点会被 Cloudflare Turnstile 拦截。到 [enter.pollinations.ai](https://enter.pollinations.ai) 登录后免费生成 Key，填入「设置」即可稳定生成并解锁更多模型。有 Key 时走 OpenAI 兼容接口 `gen.pollinations.ai/v1/images/generations`，无 Key 时回退到 `image.pollinations.ai/prompt/...`。
- 设置存 `chrome.storage.local`，仅本插件可读。

## 技术栈

- Vite + @crxjs/vite-plugin（MV3）
- Vue 3 + TypeScript + Pinia
- markdown-it + 自定义 `[AI配图](提示词)` 块规则 + 本地命名资源映射
- 渲染核心借鉴 md.doocs.org 的公众号主题样式与 HTML 清洗思路（样式以 inline style 注入，保证粘贴到公众号后不丢样式）

## 目录结构

```
src/
├── background/index.ts        # service worker：打开编辑器、发布消息路由
├── content/                   # 注入 mp.weixin.qq.com 的发布脚本
│   ├── publish.content.ts
│   ├── publish.style.css
│   └── selectors.ts
├── editor/                    # 编辑器大标签页
│   ├── App.vue
│   ├── main.ts
│   ├── components/            # SideToolbar / MarkdownPane / PreviewPane /
│   │                          # ThemeSwitcher / SettingsPanel / PublishDialog / StatusBar
│   ├── stores/                # article / settings（Pinia + chrome.storage）
│   ├── lib/                   # render / sanitize / export / theme / ai-image / themes
│   └── styles/
├── shared/messages.ts         # 跨上下文消息类型
└── manifest.config.ts
```

## 打包上架

```bash
npm run build
npm run zip      # 产出 autogzh-<version>.zip
```

将 zip 上传到 [Chrome Web Store 开发者后台](https://chrome.google.com/webstore/devconsole)。

## 已知限制与风险

- **mp.weixin.qq.com 页面结构变动**会导致自动填入失效。选择器集中在 `src/content/selectors.ts`，失效时会给出明确错误，并可用"复制富文本 HTML"兜底。
- **配图标记索引**按文中出现顺序匹配；大幅编辑后顺序变化可能导致已生成图片与标记错位，重新生成即可。
- 首版不含代码高亮、数学公式、本地历史记录，后续可迭代。

## 许可

MIT
