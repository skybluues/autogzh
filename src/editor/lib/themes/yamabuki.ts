import type { Theme } from '../theme'

// 山吹：金黄色标题，特色下划线。灵感来自 MdNice「山吹」。
export const yamabukiTheme: Theme = {
  id: 'yamabuki',
  name: '山吹',
  inline: {
    '': 'color: #4a4a4a; font-size: 16px; line-height: 1.8; letter-spacing: 0.03em; word-break: break-word; background: #fffdf5',
    'h1': 'margin: 30px 0 16px; font-size: 23px; font-weight: 700; color: #b8860b; line-height: 1.4; text-align: center; border-bottom: 2px dashed #e6c34a; padding-bottom: 10px',
    'h2': 'margin: 26px 0 14px; font-size: 19px; font-weight: 700; color: #b8860b; line-height: 1.4; background: linear-gradient(to right, #fff3c4, #fffdf5); padding: 6px 12px; border-radius: 4px',
    'h3': 'margin: 22px 0 10px; font-size: 17px; font-weight: 700; color: #a37a09; line-height: 1.4; border-bottom: 1px solid #e6c34a',
    'h4': 'margin: 18px 0 8px; font-size: 15px; font-weight: 700; color: #a37a09',
    'p': 'margin: 16px 0; color: #4a4a4a; line-height: 1.8; letter-spacing: 0.03em; text-align: justify',
    'a': 'color: #b8860b; text-decoration: none; border-bottom: 1px solid #e6c34a',
    'strong, b': 'font-weight: 700; color: #b8860b',
    'em, i': 'font-style: italic; color: #8a7a3a',
    'ul, ol': 'margin: 16px 0; padding-left: 26px; color: #4a4a4a',
    'li': 'margin: 7px 0; line-height: 1.8',
    'blockquote': 'margin: 18px 0; padding: 12px 18px; background: #fff8d6; border-left: 4px solid #e6c34a; color: #6b5a1e; font-size: 15px',
    'code': 'font-family: "JetBrains Mono", Menlo, Consolas, monospace; font-size: 14px; color: #a37a09; background: #fff8d6; padding: 2px 6px; border-radius: 3px',
    'pre': 'margin: 18px 0; padding: 16px; background: #2b2618; color: #f5e9c4; border-radius: 6px; overflow: auto; font-size: 14px; line-height: 1.6',
    'pre code': 'color: #f5e9c4; background: transparent; padding: 0; font-size: 14px',
    'img': 'max-width: 100%; border-radius: 6px; display: block; margin: 18px auto; border: 3px solid #fff3c4',
    'hr': 'border: none; border-top: 2px dashed #e6c34a; margin: 28px 0',
    'table': 'width: 100%; border-collapse: collapse; margin: 18px 0; font-size: 15px',
    'th, td': 'border: 1px solid #e6c34a; padding: 8px 12px; text-align: left',
    'th': 'background: #fff8d6; color: #b8860b; font-weight: 700',
  },
}
