import type { Theme } from '../theme'

// 文艺：衬线正文，鼠尾草绿点缀，宽行距，文艺清新风。
export const literaryTheme: Theme = {
  id: 'literary',
  name: '文艺',
  inline: {
    '': 'color: #2b2b2b; font-size: 16px; line-height: 1.85; letter-spacing: 0.04em; word-break: break-word; background: #fdfcf9; font-family: "Source Han Serif SC", "Noto Serif SC", Georgia, serif',
    'h1': 'margin: 32px 0 16px; font-size: 23px; font-weight: 700; color: #4a6b4a; line-height: 1.5; text-align: center; font-family: "Source Han Serif SC", "Noto Serif SC", Georgia, serif',
    'h2': 'margin: 28px 0 14px; font-size: 19px; font-weight: 700; color: #4a6b4a; line-height: 1.5; border-bottom: 1px solid #d8e2d8; padding-bottom: 6px',
    'h3': 'margin: 24px 0 12px; font-size: 17px; font-weight: 700; color: #5a7a5a; line-height: 1.5',
    'h4': 'margin: 20px 0 10px; font-size: 15px; font-weight: 700; color: #5a7a5a',
    'p': 'margin: 20px 0; color: #2b2b2b; line-height: 1.9; letter-spacing: 0.04em; text-align: justify; text-indent: 2em',
    'a': 'color: #4a6b4a; text-decoration: none; border-bottom: 1px solid #b8c8b8',
    'strong, b': 'font-weight: 700; color: #3a5a3a',
    'em, i': 'font-style: italic; color: #6b8a6b',
    'ul, ol': 'margin: 20px 0; padding-left: 26px; color: #2b2b2b',
    'li': 'margin: 8px 0; line-height: 1.85',
    'blockquote': 'margin: 22px 0; padding: 14px 20px; background: #f2f6f0; border-left: 3px solid #8aa88a; color: #4a5a4a; font-size: 15px; font-style: italic',
    'code': 'font-family: "JetBrains Mono", Menlo, Consolas, monospace; font-size: 13.5px; color: #4a6b4a; background: #f2f6f0; padding: 2px 6px; border-radius: 3px',
    'pre': 'margin: 20px 0; padding: 16px; background: #f5f3ec; border: 1px solid #e0dccc; border-radius: 4px; overflow: auto; font-size: 13.5px; line-height: 1.6',
    'pre code': 'color: #3a4a3a; background: transparent; padding: 0; font-size: 13.5px',
    'img': 'max-width: 100%; border-radius: 4px; display: block; margin: 22px auto; box-shadow: 0 2px 8px rgba(74, 107, 74, 0.12)',
    'hr': 'border: none; border-top: 1px solid #d8e2d8; margin: 32px 0',
    'table': 'width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 15px',
    'th, td': 'border: 1px solid #d8e2d8; padding: 10px 14px; text-align: left',
    'th': 'background: #f2f6f0; color: #4a6b4a; font-weight: 700',
  },
}
