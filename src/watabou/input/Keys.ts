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
  /** A press of a key already down: the browser's repeat of a held key. */
  public repeat: boolean

  constructor(code: number, pressed: boolean, repeat = false) {
    this.code = code
    this.pressed = pressed
    this.repeat = repeat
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

  /**
   * `PAD_0` + n for a gamepad's button n, in the standard mapping (0 A,
   * 1 B, 2 X, 3 Y, 4 LB, 5 RB, 6 LT, 7 RT, 8 Select, 9 Start, 10 L3, 11 R3).
   * Web addition (Gamepads): far from Android's codes. B and Start send BACK
   * and MENU instead, and the d-pad and stick the arrows, so they are not
   * among these.
   */
  public static readonly PAD_0 = 1000

  public static event = new Signal<Key>(true)

  private static readonly PAD_NAMES = [
    'A',
    'B',
    'X',
    'Y',
    'LB',
    'RB',
    'LT',
    'RT',
    'Select',
    'Start',
    'L3',
    'R3',
  ]

  /** A key's name, for showing what is bound to what. */
  public static nameOf(code: number): string {
    switch (code) {
      case Keys.BACK:
        return 'Esc'
      case Keys.MENU:
        return 'Menu'
      case Keys.DPAD_UP:
        return 'Up'
      case Keys.DPAD_DOWN:
        return 'Down'
      case Keys.DPAD_LEFT:
        return 'Left'
      case Keys.DPAD_RIGHT:
        return 'Right'
      case Keys.ENTER:
        return 'Enter'
      case Keys.SPACE:
        return 'Space'
      case Keys.PERIOD:
        return '.'
      case Keys.MOVE_HOME:
        return 'Home'
      case Keys.MOVE_END:
        return 'End'
      case Keys.PAGE_UP:
        return 'PgUp'
      case Keys.PAGE_DOWN:
        return 'PgDn'
      case Keys.NUMPAD_DOT:
        return 'Num .'
    }
    if (code >= Keys.PAD_0 && code < Keys.PAD_0 + Keys.PAD_NAMES.length) {
      return 'Pad ' + Keys.PAD_NAMES[code - Keys.PAD_0]
    }
    if (code >= Keys.DIGIT_0 && code <= Keys.DIGIT_0 + 9) {
      return String(code - Keys.DIGIT_0)
    }
    if (code >= Keys.NUMPAD_0 && code <= Keys.NUMPAD_0 + 9) {
      return 'Num ' + (code - Keys.NUMPAD_0)
    }
    if (code >= Keys.LETTER_A && code < Keys.LETTER_A + 26) {
      return String.fromCharCode(65 + code - Keys.LETTER_A)
    }
    return '#' + code
  }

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

  /**
   * Web addition (PORTING.md, "Input"): the keys down, as their events say,
   * whoever takes the events (an open window takes them all), so a hold
   * can be asked about.
   */
  private static readonly held = new Set<number>()

  public static isHeld(code: number): boolean {
    return Keys.held.has(code)
  }

  /** The page lost the keyboard (hidden, or blurred): no keyup will come. */
  public static releaseAll(): void {
    Keys.held.clear()
  }

  public static processKeyEvent(code: number, pressed: boolean): void {
    const repeat = pressed && Keys.held.has(code)
    if (pressed) {
      Keys.held.add(code)
    } else {
      Keys.held.delete(code)
    }
    Keys.event.dispatch(new Key(code, pressed, repeat))
  }
}
