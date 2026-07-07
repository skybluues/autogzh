import type { Theme } from '../theme'

// WeChat-green default theme, inspired by md.doocs.org's default style.
export const defaultTheme: Theme = {
  id: 'default',
  name: '微信绿（默认）',
  inline: {
    '': 'color: #1f2937; font-size: 16px; line-height: 1.75; letter-spacing: 0.05em; word-break: break-word; background: #ffffff',
    'h1': 'margin: 24px 0 12px; font-size: 22px; font-weight: 600; color: #1f2937; line-height: 1.3; border-bottom: 2px solid #07c160; padding-bottom: 6px',
    'h2': 'margin: 22px 0 10px; font-size: 19px; font-weight: 600; color: #07c160; line-height: 1.3; border-left: 4px solid #07c160; padding-left: 10px',
    'h3': 'margin: 20px 0 8px; font-size: 17px; font-weight: 600; color: #1f2937; line-height: 1.3',
    'h4': 'margin: 18px 0 8px; font-size: 15px; font-weight: 600; color: #374151',
    'p': 'margin: 14px 0; color: #1f2937; line-height: 1.75; letter-spacing: 0.05em',
    'a': 'color: #576b95; text-decoration: none; border-bottom: 1px solid #576b95',
    'strong, b': 'font-weight: 600; color: #07c160',
    'em, i': 'font-style: italic; color: #6b7280',
    'ul, ol': 'margin: 14px 0; padding-left: 24px; color: #1f2937',
    'li': 'margin: 6px 0; line-height: 1.75',
    'blockquote': 'margin: 16px 0; padding: 10px 16px; background: #f6f8fa; border-left: 3px solid #07c160; color: #4b5563; font-size: 15px',
    'code': 'font-family: Menlo, Consolas, monospace; font-size: 14px; color: #c7254e; background: #f9f2f4; padding: 2px 6px; border-radius: 4px',
    'pre': 'margin: 16px 0; padding: 16px; background: #f6f8fa; border-radius: 6px; overflow: auto; font-size: 14px; line-height: 1.6',
    'pre code': 'color: #1f2937; background: transparent; padding: 0; font-size: 14px',
    'img': 'max-width: 100%; border-radius: 6px; display: block; margin: 16px auto',
    'hr': 'border: none; border-top: 1px solid #e5e7eb; margin: 24px 0',
    'table': 'width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 15px',
    'th, td': 'border: 1px solid #e5e7eb; padding: 8px 12px; text-align: left',
    'th': 'background: #f6f8fa; font-weight: 600',
  },
}
