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

import { Random } from '@/watabou/utils/Random'
import { Level } from './Level'

/**
 * A cellular automaton that grows organic blobs — the water and grass patches.
 * Seed a random fill, then for each generation a cell lives with 4+ live
 * neighbours if already alive, or 5+ to be born.
 */
export class Patch {
  private constructor() {}

  // Allocated lazily: Level would otherwise be read during module evaluation.
  private static cur: boolean[] = []
  private static off: boolean[] = []

  public static generate(seed: number, nGen: number): boolean[] {
    const w = Level.WIDTH
    const h = Level.HEIGHT

    if (Patch.off.length !== Level.LENGTH) {
      Patch.cur = new Array<boolean>(Level.LENGTH).fill(false)
      Patch.off = new Array<boolean>(Level.LENGTH).fill(false)
    }

    let cur = Patch.cur
    let off = Patch.off

    // Web addition (PORTING.md, "Divergences"): the generations never write
    // the border, so upstream leaves the last call's there, and a floor's
    // patches depend on the floor built before. Clearing it makes a seeded
    // floor the same every time. The border is wall on every level.
    cur.fill(false)

    for (let i = 0; i < Level.LENGTH; i++) {
      off[i] = Random.Float() < seed
    }

    for (let i = 0; i < nGen; i++) {
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const pos = x + y * w
          let count = 0
          if (off[pos - w - 1]) count++
          if (off[pos - w]) count++
          if (off[pos - w + 1]) count++
          if (off[pos - 1]) count++
          if (off[pos + 1]) count++
          if (off[pos + w - 1]) count++
          if (off[pos + w]) count++
          if (off[pos + w + 1]) count++

          if (!off[pos] && count >= 5) {
            cur[pos] = true
          } else if (off[pos] && count >= 4) {
            cur[pos] = true
          } else {
            cur[pos] = false
          }
        }
      }

      const tmp = cur
      cur = off
      off = tmp
    }

    Patch.cur = cur
    Patch.off = off

    return off
  }
}
