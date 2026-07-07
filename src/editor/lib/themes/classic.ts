import type { Theme } from '../theme'

export const classicTheme: Theme = {
  id: 'classic',
  name: '经典藏青',
  inline: {
    '': 'color: #1f2d3d; font-size: 16px; line-height: 1.75; letter-spacing: 0.04em; word-break: break-word; background: #ffffff',
    'h1': 'margin: 24px 0 12px; font-size: 22px; font-weight: 600; color: #1f2d3d; line-height: 1.3',
    'h2': 'margin: 22px 0 10px; font-size: 19px; font-weight: 600; color: #ffffff; background: #34495e; padding: 6px 12px; border-radius: 4px',
    'h3': 'margin: 20px 0 8px; font-size: 17px; font-weight: 600; color: #34495e; line-height: 1.3; border-bottom: 1px solid #34495e; padding-bottom: 4px',
    'h4': 'margin: 18px 0 8px; font-size: 15px; font-weight: 600; color: #34495e',
    'p': 'margin: 14px 0; color: #1f2d3d; line-height: 1.75; letter-spacing: 0.04em; text-indent: 2em',
    'a': 'color: #34495e; text-decoration: none; border-bottom: 1px dashed #34495e',
    'strong, b': 'font-weight: 600; color: #c0392b',
    'ul, ol': 'margin: 14px 0; padding-left: 24px; color: #1f2d3d',
    'li': 'margin: 6px 0; line-height: 1.75',
    'blockquote': 'margin: 16px 0; padding: 10px 16px; background: #ecf0f1; border-left: 4px solid #34495e; color: #34495e; font-size: 15px',
    'code': 'font-family: Menlo, Consolas, monospace; font-size: 14px; color: #c0392b; background: #ecf0f1; padding: 2px 6px; border-radius: 3px',
    'pre': 'margin: 16px 0; padding: 16px; background: #34495e; color: #ecf0f1; border-radius: 6px; overflow: auto; font-size: 14px; line-height: 1.6',
    'pre code': 'color: #ecf0f1; background: transparent; padding: 0; font-size: 14px',
    'img': 'max-width: 100%; border-radius: 4px; display: block; margin: 16px auto; border: 1px solid #ecf0f1',
    'hr': 'border: none; border-top: 2px dashed #bdc3c7; margin: 24px 0',
    'table': 'width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 15px',
    'th, td': 'border: 1px solid #bdc3c7; padding: 8px 12px; text-align: left',
    'th': 'background: #34495e; color: #ffffff; font-weight: 600',
  },
}
