import type { Theme } from '../theme'

// 墨黑：极简黑白，衬线标题，无装饰。灵感来自 MdNice「极客黑 / 墨黑」。
export const inkBlackTheme: Theme = {
  id: 'inkBlack',
  name: '墨黑',
  inline: {
    '': 'color: #111111; font-size: 16px; line-height: 1.8; letter-spacing: 0.02em; word-break: break-word; background: #ffffff',
    'h1': 'margin: 32px 0 16px; font-size: 24px; font-weight: 700; color: #111111; line-height: 1.4; font-family: "Source Han Serif SC", "Noto Serif SC", Georgia, serif',
    'h2': 'margin: 28px 0 14px; font-size: 20px; font-weight: 700; color: #111111; line-height: 1.4; font-family: "Source Han Serif SC", "Noto Serif SC", Georgia, serif; padding-bottom: 6px; border-bottom: 1px solid #e5e5e5',
    'h3': 'margin: 24px 0 12px; font-size: 17px; font-weight: 700; color: #111111; line-height: 1.4',
    'h4': 'margin: 20px 0 10px; font-size: 15px; font-weight: 700; color: #333333',
    'p': 'margin: 18px 0; color: #111111; line-height: 1.8; letter-spacing: 0.02em; text-align: justify',
    'a': 'color: #111111; text-decoration: none; border-bottom: 1px solid #111111',
    'strong, b': 'font-weight: 700; color: #000000',
    'em, i': 'font-style: italic; color: #555555',
    'ul, ol': 'margin: 18px 0; padding-left: 26px; color: #111111',
    'li': 'margin: 8px 0; line-height: 1.8',
    'blockquote': 'margin: 20px 0; padding: 12px 20px; background: #f7f7f7; border-left: 3px solid #111111; color: #333333; font-size: 15px',
    'code': 'font-family: "JetBrains Mono", Menlo, Consolas, monospace; font-size: 14px; color: #111111; background: #f2f2f2; padding: 2px 6px; border-radius: 2px',
    'pre': 'margin: 20px 0; padding: 18px; background: #f7f7f7; border: 1px solid #e5e5e5; border-radius: 2px; overflow: auto; font-size: 14px; line-height: 1.6',
    'pre code': 'color: #111111; background: transparent; padding: 0; font-size: 14px',
    'img': 'max-width: 100%; display: block; margin: 22px auto',
    'hr': 'border: none; border-top: 1px solid #e5e5e5; margin: 32px 0',
    'table': 'width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 15px',
    'th, td': 'border: 1px solid #e5e5e5; padding: 10px 14px; text-align: left',
    'th': 'background: #f7f7f7; font-weight: 700',
  },
}
