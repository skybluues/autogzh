import type { Theme } from '../theme'

// 科技青：冷色调，青色点缀，深色代码块，未来感。
export const techCyanTheme: Theme = {
  id: 'techCyan',
  name: '科技青',
  inline: {
    '': 'color: #e5e7eb; font-size: 16px; line-height: 1.75; letter-spacing: 0.02em; word-break: break-word; background: #0d1117',
    'h1': 'margin: 28px 0 14px; font-size: 22px; font-weight: 700; color: #22d3ee; line-height: 1.4; border-bottom: 1px solid #1f2937; padding-bottom: 8px',
    'h2': 'margin: 24px 0 12px; font-size: 19px; font-weight: 700; color: #22d3ee; line-height: 1.4; background: #161b22; padding: 8px 14px; border-radius: 4px; border-left: 3px solid #22d3ee',
    'h3': 'margin: 22px 0 10px; font-size: 17px; font-weight: 700; color: #67e8f9; line-height: 1.4',
    'h4': 'margin: 18px 0 8px; font-size: 15px; font-weight: 700; color: #67e8f9',
    'p': 'margin: 16px 0; color: #d1d5db; line-height: 1.8; letter-spacing: 0.02em',
    'a': 'color: #22d3ee; text-decoration: none; border-bottom: 1px solid #155e63',
    'strong, b': 'font-weight: 700; color: #22d3ee',
    'em, i': 'font-style: italic; color: #9ca3af',
    'ul, ol': 'margin: 16px 0; padding-left: 26px; color: #d1d5db',
    'li': 'margin: 6px 0; line-height: 1.8',
    'blockquote': 'margin: 18px 0; padding: 12px 18px; background: #161b22; border-left: 3px solid #22d3ee; color: #9ca3af; font-size: 15px',
    'code': 'font-family: "JetBrains Mono", Menlo, Consolas, monospace; font-size: 14px; color: #22d3ee; background: #161b22; padding: 2px 6px; border-radius: 3px',
    'pre': 'margin: 18px 0; padding: 16px; background: #161b22; border: 1px solid #1f2937; border-radius: 6px; overflow: auto; font-size: 14px; line-height: 1.6',
    'pre code': 'color: #e5e7eb; background: transparent; padding: 0; font-size: 14px',
    'img': 'max-width: 100%; border-radius: 6px; display: block; margin: 18px auto; border: 1px solid #1f2937',
    'hr': 'border: none; border-top: 1px solid #1f2937; margin: 26px 0',
    'table': 'width: 100%; border-collapse: collapse; margin: 18px 0; font-size: 14px',
    'th, td': 'border: 1px solid #1f2937; padding: 8px 12px; text-align: left',
    'th': 'background: #161b22; color: #22d3ee; font-weight: 700',
  },
}
