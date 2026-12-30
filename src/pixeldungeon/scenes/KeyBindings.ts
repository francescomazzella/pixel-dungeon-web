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

import { Keys } from '@/watabou/input/Keys'
import { Level } from '@/pixeldungeon/levels/Level'

/**
 * What a key does on the map. Web addition (PORTING.md, "Divergences"):
 * upstream is played by touch alone.
 *
 * - The arrows, and the keypad with diagonals, step the hero (or, when a wand
 *   or a throw is waiting for a cell, aim at the cell next to him). With Num
 *   Lock off the keypad sends Home/PgUp/End/PgDn, which step diagonally too.
 * - Space, the full stop, the keypad's 5 and its dot wait a turn; Z rests
 *   until something happens, as a long press on the wait button does.
 * - S searches, I opens the backpack, X examines a cell, 1 and 2 use the
 *   quickslots, L lists the messages so far (WndMessages).
 * - E explores until something comes up (again: stops); D walks to the
 *   stairs down and takes them, U the stairs up (Explore).
 */
export type KeyAction =
  | { kind: 'step'; offset: number }
  | { kind: 'wait' }
  | { kind: 'rest' }
  | { kind: 'search' }
  | { kind: 'inventory' }
  | { kind: 'examine' }
  | { kind: 'quickslot'; primary: boolean }
  | { kind: 'messages' }
  | { kind: 'explore' }
  | { kind: 'travel'; down: boolean }

const letter = (c: string): number => Keys.LETTER_A + (c.charCodeAt(0) - 65)

export class KeyBindings {
  private constructor() {}

  public static actionOf(code: number): KeyAction | null {
    const W = Level.WIDTH
    switch (code) {
      case Keys.DPAD_UP:
      case Keys.NUMPAD_0 + 8:
        return { kind: 'step', offset: -W }
      case Keys.DPAD_DOWN:
      case Keys.NUMPAD_0 + 2:
        return { kind: 'step', offset: +W }
      case Keys.DPAD_LEFT:
      case Keys.NUMPAD_0 + 4:
        return { kind: 'step', offset: -1 }
      case Keys.DPAD_RIGHT:
      case Keys.NUMPAD_0 + 6:
        return { kind: 'step', offset: +1 }
      case Keys.NUMPAD_0 + 7:
      case Keys.MOVE_HOME:
        return { kind: 'step', offset: -W - 1 }
      case Keys.NUMPAD_0 + 9:
      case Keys.PAGE_UP:
        return { kind: 'step', offset: -W + 1 }
      case Keys.NUMPAD_0 + 1:
      case Keys.MOVE_END:
        return { kind: 'step', offset: +W - 1 }
      case Keys.NUMPAD_0 + 3:
      case Keys.PAGE_DOWN:
        return { kind: 'step', offset: +W + 1 }
      case Keys.SPACE:
      case Keys.PERIOD:
      case Keys.NUMPAD_0 + 5:
      case Keys.NUMPAD_DOT:
        return { kind: 'wait' }
      case letter('Z'):
        return { kind: 'rest' }
      case letter('S'):
        return { kind: 'search' }
      case letter('I'):
        return { kind: 'inventory' }
      case letter('X'):
        return { kind: 'examine' }
      case letter('L'):
        return { kind: 'messages' }
      case letter('E'):
        return { kind: 'explore' }
      case letter('D'):
        return { kind: 'travel', down: true }
      case letter('U'):
        return { kind: 'travel', down: false }
      case Keys.DIGIT_0 + 1:
        return { kind: 'quickslot', primary: true }
      case Keys.DIGIT_0 + 2:
        return { kind: 'quickslot', primary: false }
      default:
        return null
    }
  }
}
