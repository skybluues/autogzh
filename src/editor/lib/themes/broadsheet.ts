import type { Theme } from '../theme'

// 报纸：衬线报刊风，高对比，标题居中带分隔线。灵感来自 broadsheet 报纸主题。
export const broadsheetTheme: Theme = {
  id: 'broadsheet',
  name: '报纸',
  inline: {
    '': 'color: #1a1a1a; font-size: 16px; line-height: 1.75; letter-spacing: 0.01em; word-break: break-word; background: #faf8f5; font-family: "Source Han Serif SC", "Noto Serif SC", Georgia, "Times New Roman", serif',
    'h1': 'margin: 32px 0 12px; font-size: 26px; font-weight: 700; color: #1a1a1a; line-height: 1.3; text-align: center; border-top: 3px solid #1a1a1a; border-bottom: 1px solid #1a1a1a; padding: 12px 0',
    'h2': 'margin: 26px 0 12px; font-size: 19px; font-weight: 700; color: #1a1a1a; line-height: 1.4; border-bottom: 2px solid #1a1a1a; padding-bottom: 4px',
    'h3': 'margin: 22px 0 10px; font-size: 17px; font-weight: 700; color: #1a1a1a; line-height: 1.4',
    'h4': 'margin: 18px 0 8px; font-size: 15px; font-weight: 700; color: #333333; font-style: italic',
    'p': 'margin: 16px 0; color: #1a1a1a; line-height: 1.8; letter-spacing: 0.01em; text-align: justify; font-family: "Source Han Serif SC", "Noto Serif SC", Georgia, serif',
    'a': 'color: #8b0000; text-decoration: none; border-bottom: 1px solid #8b0000',
    'strong, b': 'font-weight: 700; color: #000000',
    'em, i': 'font-style: italic; color: #555555',
    'ul, ol': 'margin: 16px 0; padding-left: 24px; color: #1a1a1a',
    'li': 'margin: 6px 0; line-height: 1.8',
    'blockquote': 'margin: 20px 0; padding: 12px 20px; background: #f0ede8; border-left: 4px solid #8b0000; color: #333333; font-size: 15px; font-style: italic',
    'code': 'font-family: "JetBrains Mono", Menlo, Consolas, monospace; font-size: 13.5px; color: #8b0000; background: #f0ede8; padding: 2px 6px; border-radius: 2px',
    'pre': 'margin: 18px 0; padding: 16px; background: #1a1a1a; color: #f5f0e8; border-radius: 2px; overflow: auto; font-size: 13.5px; line-height: 1.6',
    'pre code': 'color: #f5f0e8; background: transparent; padding: 0; font-size: 13.5px',
    'img': 'max-width: 100%; display: block; margin: 20px auto; border: 1px solid #e0ddd8',
    'hr': 'border: none; border-top: 1px solid #1a1a1a; margin: 28px 0',
    'table': 'width: 100%; border-collapse: collapse; margin: 18px 0; font-size: 15px',
    'th, td': 'border: 1px solid #e0ddd8; padding: 8px 12px; text-align: left',
    'th': 'background: #f0ede8; font-weight: 700; border-bottom: 2px solid #1a1a1a',
  },
}
