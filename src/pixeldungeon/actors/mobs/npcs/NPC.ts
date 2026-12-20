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

import { bindLate } from '@/pixeldungeon/late'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Level } from '@/pixeldungeon/levels/Level'
import { Mob } from '../Mob'

/**
 * Something that stands in the dungeon and is spoken to rather than fought.
 *
 * One hit point, no experience, not hostile, and it never comes when called.
 */
export abstract class NPC extends Mob {
  constructor() {
    super()

    this.HP = this.HT = 1
    this.EXP = 0

    this.hostile = false
    this.state = this.PASSIVE
  }

  /** Tosses whatever is underfoot onto a neighbouring cell. */
  protected throwItem(): void {
    const heap = Dungeon.level.heaps.get(this.pos)
    if (heap === null) {
      return
    }

    let n: number
    do {
      n = this.pos + Level.NEIGHBOURS8[Random.Int(8)]
    } while (!Level.passable[n] && !Level.avoid[n])

    Dungeon.level.drop(heap.pickUp(), n).sprite?.drop(this.pos)
  }

  public override beckon(_cell: number): void {}

  public abstract interact(): void
}

bindLate('NPC', NPC)
