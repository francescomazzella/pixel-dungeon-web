/*
 * Pixel Dungeon
 * Copyright (C) 2012-2015 Oleg Dolya
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>
 */

import { NinePatch } from '@/watabou/noosa/NinePatch'
import { Assets } from './Assets'

/** The regions of `chrome.png` that back every window, button and tab. */
export type ChromeType =
  | 'TOAST'
  | 'TOAST_TR'
  | 'WINDOW'
  | 'BUTTON'
  | 'TAG'
  | 'SCROLL'
  | 'TAB_SET'
  | 'TAB_SELECTED'
  | 'TAB_UNSELECTED'

export class Chrome {
  private constructor() {}

  public static get(type: ChromeType): NinePatch | null {
    switch (type) {
      case 'WINDOW':
        return NinePatch.regionUniform(Assets.CHROME, 0, 0, 22, 22, 7)
      case 'TOAST':
        return NinePatch.regionUniform(Assets.CHROME, 22, 0, 18, 18, 5)
      case 'TOAST_TR':
        return NinePatch.regionUniform(Assets.CHROME, 40, 0, 18, 18, 5)
      case 'BUTTON':
        return NinePatch.regionUniform(Assets.CHROME, 58, 0, 6, 6, 2)
      case 'TAG':
        return NinePatch.regionUniform(Assets.CHROME, 22, 18, 16, 14, 3)
      case 'SCROLL':
        return new NinePatch(Assets.CHROME, 32, 32, 32, 32, 5, 11, 5, 11)
      case 'TAB_SET':
        return new NinePatch(Assets.CHROME, 64, 0, 22, 22, 7, 7, 7, 7)
      case 'TAB_SELECTED':
        return new NinePatch(Assets.CHROME, 64, 22, 10, 14, 4, 7, 4, 6)
      case 'TAB_UNSELECTED':
        return new NinePatch(Assets.CHROME, 74, 22, 10, 14, 4, 7, 4, 6)
      default:
        return null
    }
  }
}
