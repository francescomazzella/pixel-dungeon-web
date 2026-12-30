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
import { idiv } from '@/java/lang'
import { Camera } from '@/watabou/noosa/Camera'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { ResultDescriptions } from '@/pixeldungeon/ResultDescriptions'
import type { Char } from '@/pixeldungeon/actors/Char'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { Lightning } from '@/pixeldungeon/effects/Lightning'
import { Level } from '@/pixeldungeon/levels/Level'
import { SparkParticle } from '@/pixeldungeon/effects/particles/SparkParticle'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { text } from '@/pixeldungeon/content/Strings'

const name = 'lightning trap'

/** 0x66CCEE */
export class LightningTrap {
  private constructor() {}

  /**
   * Upstream's marker for damage dealt by lightning -- an empty class whose
   * identity is the whole point, since resistances are checked against it.
   */
  public static readonly LIGHTNING = new (class Electricity {})()

  public static trigger(pos: number, ch: Char | null): void {
    if (ch !== null) {
      ch.damage(Math.max(1, Random.IntBetween(idiv(ch.HP, 3), idiv(2 * ch.HP, 3))), LightningTrap.LIGHTNING)
      if (ch === Dungeon.hero) {
        Camera.main?.shake(2, 0.3)
        if (!ch.isAlive()) {
          Dungeon.fail(Utils.format(ResultDescriptions.TRAP, name, Dungeon.depth))
          GLog.n(text('levels.traps.LightningTrap.trigger.log1'))
        } else {
          // A shock that does not kill tops the hero's wands back up.
          Dungeon.hero?.belongings.charge(false)
        }
      }

      // Two bolts crossed through the cell, one vertical and one horizontal.
      const parent = ch.sprite?.parent
      if (parent !== null && parent !== undefined) {
        parent.add(new Lightning([pos - Level.WIDTH, pos + Level.WIDTH], 2, null))
        parent.add(new Lightning([pos - 1, pos + 1], 2, null))
      }
    }

    CellEmitter.center(pos)?.burst(SparkParticle.FACTORY, Random.IntRange(3, 4))
  }
}

// RingOfElements reaches LightningTrap through `late`; see late.ts.
bindLate('LightningTrap', LightningTrap)
