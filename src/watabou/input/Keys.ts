/*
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

import { Signal } from '@/watabou/utils/Signal'

export class Key {
  public code: number
  public pressed: boolean

  constructor(code: number, pressed: boolean) {
    this.code = code
    this.pressed = pressed
  }
}

/**
 * Upstream carries Android `KeyEvent` codes, and so does this: `codeOf` maps
 * the browser's `KeyboardEvent.code` onto them. Escape stands in for the BACK
 * hardware key, which is what the game uses to close windows and back out of
 * scenes.
 *
 * Upstream only ever sees BACK and MENU (and the volume keys, which Android
 * keeps). The rest of the keyboard is a web addition -- see PORTING.md,
 * "Divergences" -- and its codes are Android's own, so the two never clash.
 */
export class Keys {
  private constructor() {}

  public static readonly BACK = 4
  public static readonly MENU = 82
  public static readonly VOLUME_UP = 24
  public static readonly VOLUME_DOWN = 25

  public static readonly DPAD_UP = 19
  public static readonly DPAD_DOWN = 20
  public static readonly DPAD_LEFT = 21
  public static readonly DPAD_RIGHT = 22
  public static readonly ENTER = 66
  public static readonly SPACE = 62
  public static readonly PERIOD = 56
  public static readonly MOVE_HOME = 122
  public static readonly MOVE_END = 123
  public static readonly PAGE_UP = 92
  public static readonly PAGE_DOWN = 93
  /** `DIGIT_0` + n for the digit row's n. */
  public static readonly DIGIT_0 = 7
  /** `NUMPAD_0` + n for the keypad's n. */
  public static readonly NUMPAD_0 = 144
  public static readonly NUMPAD_DOT = 158
  /** `LETTER_A` + n for the alphabet's nth letter. */
  public static readonly LETTER_A = 29

  public static event = new Signal<Key>(true)

  /** Browser `KeyboardEvent.code` -> the engine's key code, or null for keys it ignores. */
  public static codeOf(code: string): number | null {
    switch (code) {
      case 'Escape':
        return Keys.BACK
      case 'ContextMenu':
        return Keys.MENU
      case 'ArrowUp':
        return Keys.DPAD_UP
      case 'ArrowDown':
        return Keys.DPAD_DOWN
      case 'ArrowLeft':
        return Keys.DPAD_LEFT
      case 'ArrowRight':
        return Keys.DPAD_RIGHT
      case 'Enter':
      case 'NumpadEnter':
        return Keys.ENTER
      case 'Space':
        return Keys.SPACE
      case 'Period':
        return Keys.PERIOD
      case 'Home':
        return Keys.MOVE_HOME
      case 'End':
        return Keys.MOVE_END
      case 'PageUp':
        return Keys.PAGE_UP
      case 'PageDown':
        return Keys.PAGE_DOWN
      case 'NumpadDecimal':
        return Keys.NUMPAD_DOT
    }

    let m = /^Digit([0-9])$/.exec(code)
    if (m !== null) {
      return Keys.DIGIT_0 + Number(m[1])
    }
    m = /^Numpad([0-9])$/.exec(code)
    if (m !== null) {
      return Keys.NUMPAD_0 + Number(m[1])
    }
    m = /^Key([A-Z])$/.exec(code)
    if (m !== null) {
      return Keys.LETTER_A + (m[1].charCodeAt(0) - 65)
    }
    return null
  }

  /**
   * The engine's code for a key event, or null when the key is not the game's:
   * one held with Ctrl, Cmd or Alt belongs to the browser (or the dev tools).
   */
  public static fromEvent(e: {
    code: string
    ctrlKey: boolean
    metaKey: boolean
    altKey: boolean
  }): number | null {
    return e.ctrlKey || e.metaKey || e.altKey ? null : Keys.codeOf(e.code)
  }

  public static processKeyEvent(code: number, pressed: boolean): void {
    Keys.event.dispatch(new Key(code, pressed))
  }
}
