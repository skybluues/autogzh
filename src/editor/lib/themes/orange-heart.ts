import type { Theme } from '../theme'

// 橙心：暖橙主色，温柔有力。灵感来自 MdNice「橙心」。
export const orangeHeartTheme: Theme = {
  id: 'orangeHeart',
  name: '橙心',
  inline: {
    '': 'color: #3f3f3f; font-size: 16px; line-height: 1.75; letter-spacing: 0.03em; word-break: break-word; background: #ffffff',
    'h1': 'margin: 28px 0 14px; font-size: 22px; font-weight: 600; color: #d4621b; line-height: 1.4',
    'h2': 'margin: 24px 0 12px; font-size: 19px; font-weight: 600; color: #d4621b; line-height: 1.4; border-left: 4px solid #f6a55a; padding-left: 12px',
    'h3': 'margin: 22px 0 10px; font-size: 17px; font-weight: 600; color: #d4621b; line-height: 1.4',
    'h4': 'margin: 18px 0 8px; font-size: 15px; font-weight: 600; color: #c25a18',
    'p': 'margin: 16px 0; color: #3f3f3f; line-height: 1.8; letter-spacing: 0.03em',
    'a': 'color: #d4621b; text-decoration: none; border-bottom: 1px solid #f6a55a',
    'strong, b': 'font-weight: 600; color: #d4621b',
    'em, i': 'font-style: italic; color: #8a6a4a',
    'ul, ol': 'margin: 16px 0; padding-left: 26px; color: #3f3f3f',
    'li': 'margin: 7px 0; line-height: 1.8',
    'blockquote': 'margin: 18px 0; padding: 12px 18px; background: #fff5ea; border-left: 4px solid #f6a55a; color: #7a4a1e; font-size: 15px',
    'code': 'font-family: "JetBrains Mono", Menlo, Consolas, monospace; font-size: 14px; color: #c25a18; background: #fff5ea; padding: 2px 6px; border-radius: 3px',
    'pre': 'margin: 18px 0; padding: 16px; background: #2b2b2b; color: #f5f5f5; border-radius: 6px; overflow: auto; font-size: 14px; line-height: 1.6',
    'pre code': 'color: #f5f5f5; background: transparent; padding: 0; font-size: 14px',
    'img': 'max-width: 100%; border-radius: 6px; display: block; margin: 18px auto; border: 1px solid #f6a55a',
    'hr': 'border: none; border-top: 2px solid #f6a55a; margin: 28px 0; opacity: 0.5',
    'table': 'width: 100%; border-collapse: collapse; margin: 18px 0; font-size: 15px',
    'th, td': 'border: 1px solid #f6d9b8; padding: 8px 12px; text-align: left',
    'th': 'background: #fff5ea; color: #d4621b; font-weight: 600',
  },
}
