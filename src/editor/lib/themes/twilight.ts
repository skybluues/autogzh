import type { Theme } from '../theme'

// 暮光：暗色模式，深紫底色，暖色文字，护眼夜读。
export const twilightTheme: Theme = {
  id: 'twilight',
  name: '暮光（暗色）',
  inline: {
    '': 'color: #d4c5a9; font-size: 16px; line-height: 1.8; letter-spacing: 0.02em; word-break: break-word; background: #1e1b2e',
    'h1': 'margin: 28px 0 14px; font-size: 22px; font-weight: 700; color: #f0c674; line-height: 1.4; border-bottom: 1px solid #3a3450; padding-bottom: 8px',
    'h2': 'margin: 24px 0 12px; font-size: 19px; font-weight: 700; color: #f0c674; line-height: 1.4; background: #2a2540; padding: 8px 14px; border-radius: 4px; border-left: 3px solid #f0c674',
    'h3': 'margin: 22px 0 10px; font-size: 17px; font-weight: 700; color: #e8b86a; line-height: 1.4',
    'h4': 'margin: 18px 0 8px; font-size: 15px; font-weight: 700; color: #e8b86a',
    'p': 'margin: 16px 0; color: #c8b896; line-height: 1.85; letter-spacing: 0.02em',
    'a': 'color: #f0c674; text-decoration: none; border-bottom: 1px solid #5a4a30',
    'strong, b': 'font-weight: 700; color: #f0c674',
    'em, i': 'font-style: italic; color: #a89878',
    'ul, ol': 'margin: 16px 0; padding-left: 26px; color: #c8b896',
    'li': 'margin: 6px 0; line-height: 1.8',
    'blockquote': 'margin: 18px 0; padding: 12px 18px; background: #2a2540; border-left: 3px solid #f0c674; color: #a89878; font-size: 15px',
    'code': 'font-family: "JetBrains Mono", Menlo, Consolas, monospace; font-size: 14px; color: #f0c674; background: #2a2540; padding: 2px 6px; border-radius: 3px',
    'pre': 'margin: 18px 0; padding: 16px; background: #15121f; border: 1px solid #3a3450; border-radius: 6px; overflow: auto; font-size: 14px; line-height: 1.6',
    'pre code': 'color: #d4c5a9; background: transparent; padding: 0; font-size: 14px',
    'img': 'max-width: 100%; border-radius: 6px; display: block; margin: 18px auto; border: 1px solid #3a3450',
    'hr': 'border: none; border-top: 1px solid #3a3450; margin: 26px 0',
    'table': 'width: 100%; border-collapse: collapse; margin: 18px 0; font-size: 14px',
    'th, td': 'border: 1px solid #3a3450; padding: 8px 12px; text-align: left',
    'th': 'background: #2a2540; color: #f0c674; font-weight: 700',
  },
}
