/*
 * Pixel Dungeon
 * Copyright (C) 2012-2015 Oleg Dolya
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
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Frost } from '@/pixeldungeon/actors/buffs/Frost'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { SnowParticle } from '@/pixeldungeon/effects/particles/SnowParticle'
import type { Fire } from './Fire'

/**
 * Not a blob at all: a one-shot chill over a cell, which freezes what stands
 * there and puts out any fire.
 */
export class Freezing {
  private constructor() {}

  /** Returns true if this cell is visible. */
  public static affect(cell: number, fire: Fire | null): boolean {
    const ch = Actor.findChar(cell)
    if (ch !== null) {
      Buff.prolong(ch, Frost, Frost.duration(ch) * Random.FloatRange(1.0, 1.5))
    }

    if (fire !== null) {
      fire.clear(cell)
    }

    const heap = Dungeon.level.heaps.get(cell)
    if (heap !== null) {
      heap.freeze()
    }

    if (Dungeon.visible[cell]) {
      CellEmitter.get(cell)?.start(SnowParticle.FACTORY, 0.2, 6)
      return true
    } else {
      return false
    }
  }
}
