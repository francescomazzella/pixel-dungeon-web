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

import { PointF } from '@/watabou/utils/PointF'
import { Signal } from '@/watabou/utils/Signal'

export class Touch {
  public start: PointF
  public current: PointF
  public down: boolean

  constructor(x: number, y: number) {
    this.start = new PointF(x, y)
    this.current = new PointF(x, y)

    this.down = true
  }

  public update(x: number, y: number): void {
    this.current.set(x, y)
  }

  public up(): Touch {
    this.down = false
    return this
  }
}

/**
 * Upstream drains a queue of Android `MotionEvent`s once per frame. Pointer
 * events already arrive one at a time with a stable `pointerId`, so this port
 * dispatches them as they come; the signal's shape is unchanged, including the
 * `null` dispatch that stands for ACTION_MOVE.
 */
export class Touchscreen {
  private constructor() {}

  public static event = new Signal<Touch | null>(true)

  public static pointers = new Map<number, Touch>()

  public static x = 0
  public static y = 0
  public static touched = false

  /** Upstream ACTION_DOWN / ACTION_POINTER_DOWN. */
  public static pointerDown(id: number, x: number, y: number): void {
    Touchscreen.x = x
    Touchscreen.y = y

    const touch = new Touch(x, y)
    Touchscreen.pointers.set(id, touch)

    if (Touchscreen.pointers.size === 1) {
      Touchscreen.touched = true
    }

    Touchscreen.event.dispatch(touch)
  }

  /** Upstream ACTION_MOVE, which updates every pointer then dispatches null. */
  public static pointerMove(id: number, x: number, y: number): void {
    const touch = Touchscreen.pointers.get(id)
    if (touch === undefined) {
      return
    }

    Touchscreen.x = x
    Touchscreen.y = y
    touch.update(x, y)

    Touchscreen.event.dispatch(null)
  }

  /** Upstream ACTION_UP / ACTION_POINTER_UP. */
  public static pointerUp(id: number): void {
    const touch = Touchscreen.pointers.get(id)
    if (touch === undefined) {
      return
    }

    Touchscreen.pointers.delete(id)
    if (Touchscreen.pointers.size === 0) {
      Touchscreen.touched = false
    }

    Touchscreen.event.dispatch(touch.up())
  }

  /** Drops every pointer, for when the page loses focus mid-gesture. */
  public static reset(): void {
    for (const touch of [...Touchscreen.pointers.values()]) {
      Touchscreen.event.dispatch(touch.up())
    }
    Touchscreen.pointers.clear()
    Touchscreen.touched = false
  }
}
