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

/**
 * One wheel event, in framebuffer pixels like Touchscreen's.
 *
 * Web addition (PORTING.md, "Divergences"): Android has no wheel. A trackpad
 * pinch arrives as a wheel event with ctrlKey set, which `pinch` reports; a
 * mouse's coarse notches, as opposed to a trackpad's stream of small pixel
 * deltas, are `notched` -- a heuristic, since no flag says which device it is.
 */
export interface WheelInput {
  x: number
  y: number
  deltaX: number
  deltaY: number
  pinch: boolean
  notched: boolean
}

export class Wheel {
  private constructor() {}

  public static event = new Signal<WheelInput>(true)

  public static isNotched(deltaMode: number, deltaY: number): boolean {
    // A notch is a whole number of pixels -- give or take the rounding a
    // fractional devicePixelRatio leaves (99.99999850988391 at 1.6).
    return deltaMode !== 0 || (Math.abs(deltaY) >= 40 && Math.abs(deltaY - Math.round(deltaY)) < 0.01)
  }
}
