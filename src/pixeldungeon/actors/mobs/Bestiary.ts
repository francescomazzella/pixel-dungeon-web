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
import type { NoArgType } from '@/java/lang'
import { notPorted, skipped } from '@/java/notPorted'
import { Random } from '@/watabou/utils/Random'
import { bindLate } from '@/pixeldungeon/late'
import type { Char } from '../Char'
import { Crab } from './Crab'
import { Goo } from './Goo'
import { Shaman } from './Shaman'
import { Bat } from './Bat'
import { Brute } from './Brute'
import { Tengu } from './Tengu'
import { Skeleton } from './Skeleton'
import { Swarm } from './Swarm'
import { Thief } from './Thief'
import { Gnoll } from './Gnoll'
import type { Mob } from './Mob'
import { Rat } from './Rat'

/** A spawn table entry; a null class is a mob that is not ported yet. */
type Entry = [chance: number, mob: NoArgType<Mob> | null]

/**
 * Which monsters a depth spawns, and how often.
 *
 * PARTIAL PORT — vertical slice. The Sewers (depths 1-4) are ported. Their rare
 * guests (Swarm, Skeleton, Thief) are not, and are re-rolled with a warning
 * rather than crashing; together they account for under 1% of spawns there.
 */
export class Bestiary {
  private constructor() {}

  public static mob(depth: number): Mob {
    const cl = Bestiary.mobClass(depth)
    return new cl()
  }

  public static mutable(depth: number): Mob {
    const cl = Bestiary.mobClass(depth)

    // Upstream promotes 1 in 30 to a rare variant (Albino, Bandit, ...).
    if (Random.Int(30) === 0) {
      skipped('Bestiary.mutable rare variants (Albino, Bandit, Shielded, Senior, Acidic)')
    }

    return new cl()
  }

  private static mobClass(depth: number): NoArgType<Mob> {
    let entries: Entry[]

    switch (depth) {
      case 1:
        entries = [[1, Rat]]
        break
      case 2:
        entries = [
          [1, Rat],
          [1, Gnoll],
        ]
        break
      case 3:
        entries = [
          [1, Rat],
          [2, Gnoll],
          [1, Crab],
          [0.02, Swarm],
        ]
        break
      case 4:
        entries = [
          [1, Rat],
          [2, Gnoll],
          [3, Crab],
          [0.02, Swarm],
          [0.01, Skeleton],
          [0.01, Thief],
        ]
        break
      case 5:
        entries = [[1, Goo]]
        break
      case 6:
        entries = [
          [4, Skeleton],
          [2, Thief],
          [1, Swarm],
          [0.2, Shaman],
        ]
        break
      case 7:
        entries = [
          [3, Skeleton],
          [1, Shaman],
          [1, Thief],
          [1, Swarm],
        ]
        break
      case 8:
        entries = [
          [3, Skeleton],
          [2, Shaman],
          [1, Gnoll],
          [1, Thief],
          [1, Swarm],
          [0.02, Bat],
        ]
        break
      case 9:
        entries = [
          [3, Skeleton],
          [3, Shaman],
          [1, Thief],
          [1, Swarm],
          [0.02, Bat],
          [0.01, Brute],
        ]
        break
      case 10:
        entries = [[1, Tengu]]
        break
      default:
        notPorted(`Bestiary.mobClass for depth ${depth} (the Sewers and the Prison are ported)`)
    }

    const available = entries.filter((e) => e[1] !== null)
    if (available.length < entries.length) {
      skipped(`Bestiary spawn table at depth ${depth} has mobs that are not ported`)
    }

    const chosen = available[Random.chances(available.map((e) => e[0]))]
    return chosen[1] as NoArgType<Mob>
  }

  public static isBoss(mob: Char): boolean {
    // Goo, Tengu, DM300, King, Yog and Yog's fists are all still to come.
    return false
  }
}

bindLate('Bestiary', Bestiary)
