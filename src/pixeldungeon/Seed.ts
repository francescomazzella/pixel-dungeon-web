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

import { Random } from '@/watabou/utils/Random'

/**
 * A run's seed as people see it: six letters and digits, `0A3FZK`.
 *
 * Every run has a seed (`Dungeon.seed`); its floors, the item names and the
 * order of special rooms come from it, so the same seed and the same choices
 * give the same dungeon. A page opened with `?seed=CODE` starts every new run
 * on that seed (`Seed.custom`).
 *
 * Web addition (PORTING.md, "Divergences"); no upstream counterpart.
 */
export class Seed {
  private constructor() {}

  /** The seed new runs take, when one was asked for; else each gets a fresh one. */
  public static custom: number | null = null

  public static toCode(seed: number): string {
    return seed.toString(36).toUpperCase().padStart(6, '0')
  }

  /**
   * A code back to its seed. Anything else -- a word, a phrase -- is a seed
   * too, through a hash, so any text names one dungeon. Blank is null.
   */
  public static parse(text: string): number | null {
    const trimmed = text.trim()
    if (trimmed === '') {
      return null
    }
    if (/^[0-9a-z]{1,6}$/i.test(trimmed)) {
      const value = parseInt(trimmed, 36)
      if (value < Random.SEED_LIMIT) {
        return value
      }
    }
    // FNV-1a over the text's UTF-16 units.
    let h = 0x811c9dc5
    for (let i = 0; i < trimmed.length; i++) {
      h = Math.imul(h ^ trimmed.charCodeAt(i), 0x01000193)
    }
    return (h >>> 0) % Random.SEED_LIMIT
  }

  /** The seed of the next new run only (the daily challenge); taken by it. */
  public static next: number | null = null

  /** The seed a new run starts on. */
  public static forNewRun(): number {
    const seed = Seed.next ?? Seed.custom ?? Random.newSeed()
    Seed.next = null
    return seed
  }

  // The parts of a run that draw from their own seed (Random.deriveSeed). A
  // floor's part is its depth.
  public static readonly PART_ITEM_NAMES = -1
  public static readonly PART_SPECIAL_ROOMS = -2
  /** Play itself: the run's own stream (Random.startPlay; PORTING.md, "Replays"). */
  public static readonly PART_PLAY = -3
}
