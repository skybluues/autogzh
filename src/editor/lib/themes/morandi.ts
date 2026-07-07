import type { Theme } from '../theme'

// 莫兰迪：低饱和度灰调，优雅克制，柔和不刺眼。
export const morandiTheme: Theme = {
  id: 'morandi',
  name: '莫兰迪',
  inline: {
    '': 'color: #4a4a48; font-size: 16px; line-height: 1.85; letter-spacing: 0.03em; word-break: break-word; background: #f7f5f0',
    'h1': 'margin: 30px 0 16px; font-size: 22px; font-weight: 600; color: #6b6960; line-height: 1.5; text-align: center',
    'h2': 'margin: 26px 0 14px; font-size: 19px; font-weight: 600; color: #f7f5f0; background: #8a8a82; padding: 8px 14px; border-radius: 3px; line-height: 1.5',
    'h3': 'margin: 22px 0 10px; font-size: 17px; font-weight: 600; color: #7a786e; line-height: 1.5; border-bottom: 1px solid #d8d4cc; padding-bottom: 6px',
    'h4': 'margin: 18px 0 8px; font-size: 15px; font-weight: 600; color: #7a786e',
    'p': 'margin: 18px 0; color: #4a4a48; line-height: 1.9; letter-spacing: 0.03em; text-align: justify',
    'a': 'color: #8a8a7e; text-decoration: none; border-bottom: 1px solid #c4c0b4',
    'strong, b': 'font-weight: 600; color: #6b6960',
    'em, i': 'font-style: italic; color: #8a8a82',
    'ul, ol': 'margin: 18px 0; padding-left: 26px; color: #4a4a48',
    'li': 'margin: 7px 0; line-height: 1.85',
    'blockquote': 'margin: 20px 0; padding: 14px 20px; background: #ede9df; border-left: 3px solid #b0aca0; color: #6b6960; font-size: 15px',
    'code': 'font-family: "JetBrains Mono", Menlo, Consolas, monospace; font-size: 13.5px; color: #6b6960; background: #ede9df; padding: 2px 6px; border-radius: 3px',
    'pre': 'margin: 20px 0; padding: 16px; background: #3a3a36; color: #d8d4cc; border-radius: 4px; overflow: auto; font-size: 13.5px; line-height: 1.6',
    'pre code': 'color: #d8d4cc; background: transparent; padding: 0; font-size: 13.5px',
    'img': 'max-width: 100%; border-radius: 4px; display: block; margin: 20px auto; filter: saturate(0.85)',
    'hr': 'border: none; border-top: 1px solid #d8d4cc; margin: 30px 0',
    'table': 'width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 15px',
    'th, td': 'border: 1px solid #d8d4cc; padding: 10px 14px; text-align: left',
    'th': 'background: #ede9df; color: #6b6960; font-weight: 600',
  },
}
