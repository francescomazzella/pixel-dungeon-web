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

import { idiv } from '@/java/lang'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Level } from '@/pixeldungeon/levels/Level'

/**
 * Bresenham line from `from` to `to`, stopping at the first wall, the first
 * line-of-sight blocker, or (with `hitChars`) the first creature. `trace` holds
 * the cells walked and `distance` how many; thrown items, bolts and wands all
 * travel along it.
 */
export class Ballistica {
  private constructor() {}

  /**
   * Upstream sizes this at class-init from Level's dimensions. A plain array
   * rather than an Int32Array, so an overrun extends it instead of silently
   * dropping writes — Java would throw there instead, and neither is reachable
   * because the level border is impassable.
   */
  public static trace: number[] = []
  public static distance = 0

  public static cast(from: number, to: number, magic: boolean, hitChars: boolean): number {
    const w = Level.WIDTH
    const trace = Ballistica.trace

    const x0 = from % w
    const x1 = to % w
    const y0 = idiv(from, w)
    const y1 = idiv(to, w)

    let dx = x1 - x0
    let dy = y1 - y0

    const stepX = dx > 0 ? +1 : -1
    const stepY = dy > 0 ? +1 : -1

    dx = Math.abs(dx)
    dy = Math.abs(dy)

    let stepA: number
    let stepB: number
    let dA: number
    let dB: number

    if (dx > dy) {
      stepA = stepX
      stepB = stepY * w
      dA = dx
      dB = dy
    } else {
      stepA = stepY * w
      stepB = stepX
      dA = dy
      dB = dx
    }

    Ballistica.distance = 1
    trace[0] = from

    let cell = from

    let err = idiv(dA, 2)
    while (cell !== to || magic) {
      cell += stepA

      err += dB
      if (err >= dA) {
        err = err - dA
        cell = cell + stepB
      }

      trace[Ballistica.distance++] = cell

      if (!Level.passable[cell] && !Level.avoid[cell]) {
        // Upstream: return trace[--distance - 1]
        Ballistica.distance--
        return trace[Ballistica.distance - 1]
      }

      if (Level.losBlocking[cell] || (hitChars && Actor.findChar(cell) !== null)) {
        return cell
      }
    }

    trace[Ballistica.distance++] = cell

    return to
  }
}
