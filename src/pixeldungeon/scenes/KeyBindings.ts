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
import { Preferences } from '@/pixeldungeon/Preferences'

/**
 * What a key does on the map. Web addition (PORTING.md, "Divergences" and
 * "Quality of life"): upstream is played by touch alone.
 *
 * By default:
 * - The arrows, and the keypad with diagonals, step the hero (or, when a wand
 *   or a throw is waiting for a cell, aim at the cell next to him). With Num
 *   Lock off the keypad sends Home/PgUp/End/PgDn, which step diagonally too.
 *   A gamepad's d-pad and stick send the arrows and those four.
 * - Space, the full stop, the keypad's 5 and its dot wait a turn; Z rests
 *   until something happens, as a long press on the wait button does.
 * - S searches, I opens the backpack, X examines a cell, 1 and 2 use the
 *   quickslots, L lists the messages so far (WndMessages).
 * - E explores until something comes up (again: stops); D walks to the
 *   stairs down and takes them, U the stairs up (Explore).
 * - A strikes the nearest enemy: one beside the hero (the attack button's
 *   target first, diagonals too), or else walks to the nearest in view.
 * - A step key held walks on, a step each time the hero is ready, until it
 *   is let go or a new enemy comes into view (GameScene).
 * - A gamepad's buttons: A waits, X searches, Y the backpack, LB and RB the
 *   quickslots, LT examines, RT explores, Select the messages, L3 rests,
 *   R3 the stairs down (B is back, Start the menu).
 *
 * The player can bind any action's keys (WndKeys); what they set is kept in
 * the preferences, under `keymap`.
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
  | { kind: 'attack' }

/** Every action a key can be bound to, in the order WndKeys lists them. */
export const ACTIONS = [
  'up',
  'down',
  'left',
  'right',
  'upLeft',
  'upRight',
  'downLeft',
  'downRight',
  'wait',
  'rest',
  'search',
  'inventory',
  'examine',
  'quickslot1',
  'quickslot2',
  'messages',
  'explore',
  'descend',
  'ascend',
  'attack',
] as const

export type ActionId = (typeof ACTIONS)[number]

const letter = (c: string): number => Keys.LETTER_A + (c.charCodeAt(0) - 65)
const pad = (n: number): number => Keys.PAD_0 + n

export const DEFAULT_KEYS: Readonly<Record<ActionId, readonly number[]>> = {
  up: [Keys.DPAD_UP, Keys.NUMPAD_0 + 8],
  down: [Keys.DPAD_DOWN, Keys.NUMPAD_0 + 2],
  left: [Keys.DPAD_LEFT, Keys.NUMPAD_0 + 4],
  right: [Keys.DPAD_RIGHT, Keys.NUMPAD_0 + 6],
  upLeft: [Keys.NUMPAD_0 + 7, Keys.MOVE_HOME],
  upRight: [Keys.NUMPAD_0 + 9, Keys.PAGE_UP],
  downLeft: [Keys.NUMPAD_0 + 1, Keys.MOVE_END],
  downRight: [Keys.NUMPAD_0 + 3, Keys.PAGE_DOWN],
  wait: [Keys.SPACE, Keys.PERIOD, Keys.NUMPAD_0 + 5, Keys.NUMPAD_DOT, pad(0)],
  rest: [letter('Z'), pad(10)],
  search: [letter('S'), pad(2)],
  inventory: [letter('I'), pad(3)],
  examine: [letter('X'), pad(6)],
  quickslot1: [Keys.DIGIT_0 + 1, pad(4)],
  quickslot2: [Keys.DIGIT_0 + 2, pad(5)],
  messages: [letter('L'), pad(8)],
  explore: [letter('E'), pad(7)],
  descend: [letter('D'), pad(11)],
  ascend: [letter('U')],
  attack: [letter('A')],
}

/** Keys that can't be bound: they back out of windows and open the menu. */
const RESERVED: readonly number[] = [Keys.BACK, Keys.MENU]

const PREF = 'keymap'

export class KeyBindings {
  private constructor() {}

  private static map: Record<ActionId, number[]> | null = null
  private static byCode: Map<number, ActionId> | null = null

  /** Each action's keys, as the player has them. */
  public static keys(): Readonly<Record<ActionId, readonly number[]>> {
    if (KeyBindings.map === null) {
      KeyBindings.map = KeyBindings.load()
    }
    return KeyBindings.map
  }

  public static actionOf(code: number): KeyAction | null {
    const id = KeyBindings.index().get(code)
    return id === undefined ? null : KeyBindings.toAction(id)
  }

  /** The action `code` is bound to, if any. */
  public static boundTo(code: number): ActionId | null {
    return KeyBindings.index().get(code) ?? null
  }

  public static isReserved(code: number): boolean {
    return RESERVED.includes(code)
  }

  /**
   * Binds `code` to `action`, as well as its other keys; a key does one
   * thing, so it leaves any action it was on. Returns that action, or null.
   */
  public static bind(action: ActionId, code: number): ActionId | null {
    if (KeyBindings.isReserved(code)) {
      return null
    }
    const map = KeyBindings.copy()
    const was = KeyBindings.boundTo(code)
    if (was !== null) {
      map[was] = map[was].filter((c) => c !== code)
    }
    if (!map[action].includes(code)) {
      map[action].push(code)
    }
    KeyBindings.save(map)
    return was === action ? null : was
  }

  /** Takes every key off `action`. */
  public static clear(action: ActionId): void {
    const map = KeyBindings.copy()
    map[action] = []
    KeyBindings.save(map)
  }

  /** Back to the defaults. */
  public static reset(): void {
    KeyBindings.save(KeyBindings.defaults())
  }

  private static toAction(id: ActionId): KeyAction {
    const W = Level.WIDTH
    switch (id) {
      case 'up':
        return { kind: 'step', offset: -W }
      case 'down':
        return { kind: 'step', offset: +W }
      case 'left':
        return { kind: 'step', offset: -1 }
      case 'right':
        return { kind: 'step', offset: +1 }
      case 'upLeft':
        return { kind: 'step', offset: -W - 1 }
      case 'upRight':
        return { kind: 'step', offset: -W + 1 }
      case 'downLeft':
        return { kind: 'step', offset: +W - 1 }
      case 'downRight':
        return { kind: 'step', offset: +W + 1 }
      case 'wait':
      case 'rest':
      case 'search':
      case 'inventory':
      case 'examine':
      case 'messages':
      case 'explore':
        return { kind: id }
      case 'quickslot1':
        return { kind: 'quickslot', primary: true }
      case 'quickslot2':
        return { kind: 'quickslot', primary: false }
      case 'descend':
        return { kind: 'travel', down: true }
      case 'ascend':
        return { kind: 'travel', down: false }
      case 'attack':
        return { kind: 'attack' }
    }
  }

  private static index(): Map<number, ActionId> {
    if (KeyBindings.byCode === null) {
      const byCode = new Map<number, ActionId>()
      for (const id of ACTIONS) {
        for (const code of KeyBindings.keys()[id]) {
          byCode.set(code, id)
        }
      }
      KeyBindings.byCode = byCode
    }
    return KeyBindings.byCode
  }

  private static defaults(): Record<ActionId, number[]> {
    return Object.fromEntries(ACTIONS.map((id) => [id, [...DEFAULT_KEYS[id]]])) as Record<ActionId, number[]>
  }

  private static copy(): Record<ActionId, number[]> {
    const map = KeyBindings.keys()
    return Object.fromEntries(ACTIONS.map((id) => [id, [...map[id]]])) as Record<ActionId, number[]>
  }

  /** The stored map over the defaults: an action it doesn't name keeps its own. */
  private static load(): Record<ActionId, number[]> {
    const map = KeyBindings.defaults()
    let stored: unknown
    try {
      stored = JSON.parse(Preferences.INSTANCE.getString(PREF, '{}'))
    } catch {
      return map
    }
    if (typeof stored !== 'object' || stored === null) {
      return map
    }
    for (const id of ACTIONS) {
      const codes = (stored as Record<string, unknown>)[id]
      if (
        Array.isArray(codes) &&
        codes.every((c) => Number.isInteger(c) && !RESERVED.includes(c as number))
      ) {
        map[id] = [...(codes as number[])]
      }
    }
    return map
  }

  private static save(map: Record<ActionId, number[]>): void {
    KeyBindings.map = map
    KeyBindings.byCode = null
    Preferences.INSTANCE.putString(PREF, JSON.stringify(map))
  }

  /** Forgets what was loaded (tests). */
  public static resetForTests(): void {
    KeyBindings.map = null
    KeyBindings.byCode = null
  }
}
