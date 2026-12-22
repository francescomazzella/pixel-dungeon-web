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

import { registerClass } from '@/java/registry'
import { Random } from '@/watabou/utils/Random'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Paralysis } from '@/pixeldungeon/actors/buffs/Paralysis'
import { bindLate, late } from '@/pixeldungeon/late'
import { SeniorSprite } from '@/pixeldungeon/sprites/SeniorSprite'
import type { Char } from '../Char'
import { Monk } from './Monk'

/** One monk in thirty: he hits much harder, and now and then stuns. */
export class Senior extends Monk {
  constructor() {
    super()

    this.name = 'senior monk'
    this.spriteClass = SeniorSprite
  }

  public override damageRoll(): number {
    return Random.NormalIntRange(12, 20)
  }

  public override attackProc(enemy: Char, damage: number): number {
    if (Random.Int(10) === 0) {
      Buff.prolong(enemy, Paralysis, 1.1)
    }
    return super.attackProc(enemy, damage)
  }

  public override die(cause: unknown): void {
    super.die(cause)
    late.Badges.validateRare(this)
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Senior', Senior)
bindLate('Senior', Senior)
