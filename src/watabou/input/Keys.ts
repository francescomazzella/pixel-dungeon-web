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
 * Upstream carries Android `KeyEvent` codes. The web has no BACK or MENU
 * hardware key, so those keep synthetic codes and `codeOf` maps the browser's
 * `KeyboardEvent.code` onto them — Escape standing in for BACK, which is what
 * the game uses to close windows and back out of scenes.
 */
export class Keys {
  private constructor() {}

  public static readonly BACK = 4
  public static readonly MENU = 82
  public static readonly VOLUME_UP = 24
  public static readonly VOLUME_DOWN = 25

  public static event = new Signal<Key>(true)

  /** Browser `KeyboardEvent.code` -> the engine's key code. */
  public static codeOf(code: string): number | null {
    switch (code) {
      case 'Escape':
        return Keys.BACK
      case 'ContextMenu':
        return Keys.MENU
      default:
        return null
    }
  }

  public static processKeyEvent(code: number, pressed: boolean): void {
    Keys.event.dispatch(new Key(code, pressed))
  }
}
