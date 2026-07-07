import type { Theme } from '../theme'

export const elegantTheme: Theme = {
  id: 'elegant',
  name: '雅黑简约',
  inline: {
    '': 'color: #111827; font-size: 16px; line-height: 1.8; letter-spacing: 0.02em; word-break: break-word; background: #ffffff',
    'h1': 'margin: 28px 0 14px; font-size: 24px; font-weight: 700; color: #111827; line-height: 1.3; text-align: center',
    'h2': 'margin: 24px 0 12px; font-size: 20px; font-weight: 700; color: #111827; line-height: 1.3; text-align: center',
    'h3': 'margin: 22px 0 10px; font-size: 17px; font-weight: 700; color: #1f2937; line-height: 1.3',
    'h4': 'margin: 20px 0 8px; font-size: 15px; font-weight: 700; color: #374151',
    'p': 'margin: 16px 0; color: #111827; line-height: 1.8; letter-spacing: 0.02em; text-align: justify',
    'a': 'color: #1a73e8; text-decoration: none; border-bottom: 1px solid #1a73e8',
    'strong, b': 'font-weight: 700; color: #111827',
    'ul, ol': 'margin: 16px 0; padding-left: 26px; color: #111827',
    'li': 'margin: 8px 0; line-height: 1.8',
    'blockquote': 'margin: 18px 0; padding: 12px 18px; background: #f3f4f6; border-left: 4px solid #9ca3af; color: #374151; font-size: 15px',
    'code': 'font-family: Menlo, Consolas, monospace; font-size: 14px; color: #be185d; background: #f3f4f6; padding: 2px 6px; border-radius: 3px',
    'pre': 'margin: 18px 0; padding: 18px; background: #1f2937; color: #e5e7eb; border-radius: 8px; overflow: auto; font-size: 14px; line-height: 1.6',
    'pre code': 'color: #e5e7eb; background: transparent; padding: 0; font-size: 14px',
    'img': 'max-width: 100%; border-radius: 8px; display: block; margin: 20px auto',
    'hr': 'border: none; border-top: 1px solid #d1d5db; margin: 28px 0',
    'table': 'width: 100%; border-collapse: collapse; margin: 18px 0; font-size: 15px',
    'th, td': 'border: 1px solid #d1d5db; padding: 10px 14px; text-align: left',
    'th': 'background: #f3f4f6; font-weight: 700',
  },
}
