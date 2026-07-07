import type { Theme } from '../theme'

// 简：GitHub 风格极简，无衬线，浅灰。灵感来自 MdNice「简」。
export const githubTheme: Theme = {
  id: 'github',
  name: '简（GitHub 风）',
  inline: {
    '': 'color: #24292f; font-size: 16px; line-height: 1.7; letter-spacing: 0.01em; word-break: break-word; background: #ffffff',
    'h1': 'margin: 28px 0 14px; font-size: 22px; font-weight: 600; color: #24292f; line-height: 1.3; border-bottom: 1px solid #d0d7de; padding-bottom: 8px',
    'h2': 'margin: 26px 0 12px; font-size: 19px; font-weight: 600; color: #24292f; line-height: 1.3; border-bottom: 1px solid #d8dee4; padding-bottom: 6px',
    'h3': 'margin: 22px 0 10px; font-size: 17px; font-weight: 600; color: #24292f; line-height: 1.3',
    'h4': 'margin: 18px 0 8px; font-size: 15px; font-weight: 600; color: #24292f',
    'p': 'margin: 14px 0; color: #24292f; line-height: 1.7; letter-spacing: 0.01em',
    'a': 'color: #0969da; text-decoration: none',
    'a:hover': 'text-decoration: underline',
    'strong, b': 'font-weight: 600; color: #24292f',
    'em, i': 'font-style: italic; color: #57606a',
    'ul, ol': 'margin: 14px 0; padding-left: 28px; color: #24292f',
    'li': 'margin: 5px 0; line-height: 1.7',
    'blockquote': 'margin: 16px 0; padding: 8px 16px; background: #f6f8fa; border-left: 3px solid #d0d7de; color: #57606a; font-size: 15px',
    'code': 'font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace; font-size: 13.5px; color: #cf222e; background: rgba(175, 184, 193, 0.2); padding: 2px 6px; border-radius: 6px',
    'pre': 'margin: 16px 0; padding: 16px; background: #f6f8fa; border-radius: 8px; overflow: auto; font-size: 13.5px; line-height: 1.6; border: 1px solid #d0d7de',
    'pre code': 'color: #24292f; background: transparent; padding: 0; font-size: 13.5px',
    'img': 'max-width: 100%; border-radius: 6px; display: block; margin: 16px auto; border: 1px solid #d0d7de',
    'hr': 'border: none; border-top: 2px solid #d0d7de; margin: 24px 0',
    'table': 'width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px; display: table',
    'th, td': 'border: 1px solid #d0d7de; padding: 6px 13px; text-align: left',
    'th': 'background: #f6f8fa; font-weight: 600',
  },
}
