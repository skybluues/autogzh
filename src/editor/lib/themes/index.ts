import { defaultTheme } from './default'
import { elegantTheme } from './elegant'
import { classicTheme } from './classic'
import { inkBlackTheme } from './ink-black'
import { orangeHeartTheme } from './orange-heart'
import { yamabukiTheme } from './yamabuki'
import { githubTheme } from './github'
import { literaryTheme } from './literary'
import { businessBlueTheme } from './business-blue'
import { techCyanTheme } from './tech-cyan'
import { morandiTheme } from './morandi'
import { twilightTheme } from './twilight'
import { broadsheetTheme } from './broadsheet'
import type { Theme } from '../theme'

export const themes: Theme[] = [
  defaultTheme,
  elegantTheme,
  classicTheme,
  inkBlackTheme,
  orangeHeartTheme,
  yamabukiTheme,
  githubTheme,
  literaryTheme,
  businessBlueTheme,
  techCyanTheme,
  morandiTheme,
  twilightTheme,
  broadsheetTheme,
]

export function getTheme(id: string): Theme {
  return themes.find((t) => t.id === id) ?? defaultTheme
}

export type { Theme }
