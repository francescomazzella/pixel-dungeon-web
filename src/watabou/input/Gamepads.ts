/*
 * Pixel Dungeon Web
 * Copyright (C) 2026 Pixel Dungeon Web contributors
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

import { Lockstep } from './Lockstep'
import { Keys } from './Keys'

/** What a pad reports: the Gamepad API's shape, as much as is read. */
export interface PadState {
  readonly mapping: string
  readonly buttons: readonly { readonly pressed: boolean }[]
  readonly axes: readonly number[]
}

/**
 * Gamepads, as keys. Web addition (PORTING.md, "Quality of life"). Polled
 * each frame (Game.stepFrame): each pad in the browser's standard mapping is
 * read, and what changed goes out on Keys.event like a key going down or up,
 * so everything that takes keys takes a pad.
 *
 * - The d-pad (buttons 12-15) and the left stick send the arrows; two at
 *   once, or the stick at a slant, send the diagonals' keys (Home, PgUp,
 *   End, PgDn), as the keypad does with Num Lock off. Held, they repeat, as
 *   a held key does.
 * - B sends BACK and Start MENU; the other buttons send PAD_0 + n.
 */
export class Gamepads {
  private constructor() {}

  /** Stick travel that counts as a push; at a slant, each axis past SLANT. */
  public static readonly DEADZONE = 0.5
  private static readonly SLANT = 0.38
  /** Seconds before a held direction repeats, and between repeats. */
  public static readonly REPEAT_DELAY = 0.35
  public static readonly REPEAT_EVERY = 0.12

  private static readonly B = 1
  private static readonly START = 9
  private static readonly BUTTONS = 12 // 0-11; 12-15 are the d-pad

  private static down = new Set<number>()
  private static direction: number | null = null
  private static held = 0

  /** How the pads are read: the browser's, or a test's. */
  public static source: () => readonly (PadState | null)[] = () =>
    typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function'
      ? navigator.getGamepads()
      : []

  /** Reads the pads and sends what changed; `elapsed` seconds since the last call. */
  /**
   * Where a pad's presses go: to the start of this frame's input (Lockstep),
   * so a replay records them as it does keys.
   */
  public static key: (code: number, pressed: boolean) => void = (code, pressed) =>
    Lockstep.push(['k', code, pressed ? 1 : 0])

  public static poll(elapsed: number): void {
    const now = new Set<number>()
    let dx = 0
    let dy = 0
    for (const pad of Gamepads.source()) {
      if (pad === null || pad.mapping !== 'standard') {
        continue
      }
      for (let i = 0; i < Gamepads.BUTTONS && i < pad.buttons.length; i++) {
        if (pad.buttons[i]!.pressed) {
          now.add(Gamepads.codeOf(i))
        }
      }
      const pressed = (i: number): boolean => pad.buttons[i]?.pressed === true
      dx += (pressed(15) ? 1 : 0) - (pressed(14) ? 1 : 0)
      dy += (pressed(13) ? 1 : 0) - (pressed(12) ? 1 : 0)
      const [ax = 0, ay = 0] = pad.axes
      if (Math.hypot(ax, ay) >= Gamepads.DEADZONE) {
        dx += Math.abs(ax) >= Gamepads.SLANT ? Math.sign(ax) : 0
        dy += Math.abs(ay) >= Gamepads.SLANT ? Math.sign(ay) : 0
      }
    }

    for (const code of now) {
      if (!Gamepads.down.has(code)) {
        Gamepads.key(code, true)
      }
    }
    for (const code of Gamepads.down) {
      if (!now.has(code)) {
        Gamepads.key(code, false)
      }
    }
    Gamepads.down = now

    const direction = Gamepads.directionCode(Math.sign(dx), Math.sign(dy))
    if (direction !== Gamepads.direction) {
      if (Gamepads.direction !== null) {
        Gamepads.key(Gamepads.direction, false)
      }
      if (direction !== null) {
        Gamepads.key(direction, true)
      }
      Gamepads.direction = direction
      Gamepads.held = 0
    } else if (direction !== null) {
      const before = Gamepads.held
      Gamepads.held += elapsed
      // A repeat each time the hold passes the delay, then each interval after it.
      const count = (t: number): number =>
        t < Gamepads.REPEAT_DELAY ? 0 : 1 + Math.floor((t - Gamepads.REPEAT_DELAY) / Gamepads.REPEAT_EVERY)
      for (let n = count(Gamepads.held) - count(before); n > 0; n--) {
        Gamepads.key(direction, true)
      }
    }
  }

  /** The key a button sends. */
  public static codeOf(button: number): number {
    return button === Gamepads.B ? Keys.BACK : button === Gamepads.START ? Keys.MENU : Keys.PAD_0 + button
  }

  private static directionCode(dx: number, dy: number): number | null {
    if (dx === 0 && dy === 0) {
      return null
    }
    if (dx === 0) {
      return dy < 0 ? Keys.DPAD_UP : Keys.DPAD_DOWN
    }
    if (dy === 0) {
      return dx < 0 ? Keys.DPAD_LEFT : Keys.DPAD_RIGHT
    }
    if (dy < 0) {
      return dx < 0 ? Keys.MOVE_HOME : Keys.PAGE_UP
    }
    return dx < 0 ? Keys.MOVE_END : Keys.PAGE_DOWN
  }

  /** Forgets what was held (tests). */
  public static resetForTests(): void {
    Gamepads.down = new Set()
    Gamepads.direction = null
    Gamepads.held = 0
  }
}
