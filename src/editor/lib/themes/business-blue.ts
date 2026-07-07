import type { Theme } from '../theme'

// 商务蓝：深海军蓝，专业稳重，排版整齐。
export const businessBlueTheme: Theme = {
  id: 'businessBlue',
  name: '商务蓝',
  inline: {
    '': 'color: #1f2937; font-size: 15px; line-height: 1.75; letter-spacing: 0.02em; word-break: break-word; background: #ffffff',
    'h1': 'margin: 28px 0 14px; font-size: 22px; font-weight: 700; color: #1e3a5f; line-height: 1.4; border-bottom: 2px solid #1e3a5f; padding-bottom: 8px',
    'h2': 'margin: 24px 0 12px; font-size: 18px; font-weight: 700; color: #ffffff; background: #1e3a5f; padding: 8px 14px; border-radius: 3px; line-height: 1.4',
    'h3': 'margin: 22px 0 10px; font-size: 16px; font-weight: 700; color: #1e3a5f; line-height: 1.4; border-left: 3px solid #1e3a5f; padding-left: 10px',
    'h4': 'margin: 18px 0 8px; font-size: 14px; font-weight: 700; color: #2c4a6e',
    'p': 'margin: 14px 0; color: #1f2937; line-height: 1.8; letter-spacing: 0.02em; text-align: justify',
    'a': 'color: #1e3a5f; text-decoration: none; border-bottom: 1px solid #6b8cae',
    'strong, b': 'font-weight: 700; color: #1e3a5f',
    'em, i': 'font-style: italic; color: #4b5563',
    'ul, ol': 'margin: 14px 0; padding-left: 24px; color: #1f2937',
    'li': 'margin: 6px 0; line-height: 1.8',
    'blockquote': 'margin: 16px 0; padding: 12px 18px; background: #f0f4f8; border-left: 4px solid #1e3a5f; color: #374151; font-size: 14px',
    'code': 'font-family: "JetBrains Mono", Menlo, Consolas, monospace; font-size: 13.5px; color: #1e3a5f; background: #f0f4f8; padding: 2px 6px; border-radius: 3px',
    'pre': 'margin: 16px 0; padding: 16px; background: #1e3a5f; color: #e5e7eb; border-radius: 4px; overflow: auto; font-size: 13.5px; line-height: 1.6',
    'pre code': 'color: #e5e7eb; background: transparent; padding: 0; font-size: 13.5px',
    'img': 'max-width: 100%; border-radius: 3px; display: block; margin: 18px auto; border: 1px solid #d1d5db',
    'hr': 'border: none; border-top: 2px solid #1e3a5f; margin: 26px 0; opacity: 0.3',
    'table': 'width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px',
    'th, td': 'border: 1px solid #d1d5db; padding: 8px 12px; text-align: left',
    'th': 'background: #1e3a5f; color: #ffffff; font-weight: 700',
  },
}
