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

import { idiv, toInt } from '@/java/lang'
import { Level } from '@/pixeldungeon/levels/Level'

const MAX_DISTANCE = 8

/**
 * Recursive-shadowcasting field of view, scanned as eight octants.
 *
 * Upstream does its angle arithmetic in Java `float`, and whether a cell is
 * visible hinges on exact `>=`/`<=` comparisons against obstacle angles. JS
 * numbers are doubles, so this port rounds every intermediate through
 * `Math.fround` and stores obstacles in Float32Arrays. For + - * /, rounding the
 * double result to float gives the correctly rounded float result, so the
 * visible set matches upstream bit for bit.
 *
 * Upstream also caches `Level.WIDTH`/`HEIGHT` in static fields. Level imports
 * this module, so reading Level during module evaluation would hit the import
 * cycle; the dimensions are read at call time instead.
 */
export class ShadowCaster {
  private constructor() {}

  private static distance = 0
  private static limits: number[] = []

  private static losBlocking: boolean[] = []
  private static fieldOfView: boolean[] = []

  private static readonly rounding: number[][] = ShadowCaster.buildRounding()

  private static buildRounding(): number[][] {
    const rounding: number[][] = new Array<number[]>(MAX_DISTANCE + 1)
    rounding[0] = []
    for (let i = 1; i <= MAX_DISTANCE; i++) {
      rounding[i] = new Array<number>(i + 1).fill(0)
      for (let j = 1; j <= i; j++) {
        rounding[i][j] = toInt(Math.min(j, Math.round(i * Math.cos(Math.asin(j / (i + 0.5))))))
      }
    }
    return rounding
  }

  private static readonly obs = new (class Obstacles {
    private static readonly SIZE = idiv((MAX_DISTANCE + 1) * (MAX_DISTANCE + 1), 2)
    private readonly a1 = new Float32Array(Obstacles.SIZE)
    private readonly a2 = new Float32Array(Obstacles.SIZE)

    private length = 0
    private limit = 0

    public reset(): void {
      this.length = 0
      this.limit = 0
    }

    public add(o1: number, o2: number): void {
      if (this.length > this.limit && o1 <= this.a2[this.length - 1]) {
        // Merging several blocking cells
        this.a2[this.length - 1] = o2
      } else {
        this.a1[this.length] = o1
        this.a2[this.length++] = o2
      }
    }

    public isBlocked(a: number): boolean {
      for (let i = 0; i < this.limit; i++) {
        if (a >= this.a1[i] && a <= this.a2[i]) {
          return true
        }
      }
      return false
    }

    public nextRow(): void {
      this.limit = this.length
    }
  })()

  public static castShadow(x: number, y: number, fieldOfView: boolean[], distance: number): void {
    ShadowCaster.losBlocking = Level.losBlocking

    ShadowCaster.distance = distance
    ShadowCaster.limits = ShadowCaster.rounding[distance]

    ShadowCaster.fieldOfView = fieldOfView
    fieldOfView.fill(false)
    fieldOfView[y * Level.WIDTH + x] = true

    ShadowCaster.scanSector(x, y, +1, +1, 0, 0)
    ShadowCaster.scanSector(x, y, -1, +1, 0, 0)
    ShadowCaster.scanSector(x, y, +1, -1, 0, 0)
    ShadowCaster.scanSector(x, y, -1, -1, 0, 0)
    ShadowCaster.scanSector(x, y, 0, 0, +1, +1)
    ShadowCaster.scanSector(x, y, 0, 0, -1, +1)
    ShadowCaster.scanSector(x, y, 0, 0, +1, -1)
    ShadowCaster.scanSector(x, y, 0, 0, -1, -1)
  }

  private static scanSector(cx: number, cy: number, m1: number, m2: number, m3: number, m4: number): void {
    const { obs, limits, losBlocking, fieldOfView } = ShadowCaster
    const WIDTH = Level.WIDTH
    const HEIGHT = Level.HEIGHT

    obs.reset()

    for (let p = 1; p <= ShadowCaster.distance; p++) {
      const dq2 = Math.fround(0.5 / p)

      const pp = limits[p]
      for (let q = 0; q <= pp; q++) {
        const x = cx + q * m1 + p * m3
        const y = cy + p * m2 + q * m4

        if (y >= 0 && y < HEIGHT && x >= 0 && x < WIDTH) {
          const a0 = Math.fround(q / p)
          const a1 = Math.fround(a0 - dq2)
          const a2 = Math.fround(a0 + dq2)

          const pos = y * WIDTH + x

          if (obs.isBlocked(a0) && obs.isBlocked(a1) && obs.isBlocked(a2)) {
            // Do nothing
          } else {
            fieldOfView[pos] = true
          }

          if (losBlocking[pos]) {
            obs.add(a1, a2)
          }
        }
      }

      obs.nextRow()
    }
  }
}
