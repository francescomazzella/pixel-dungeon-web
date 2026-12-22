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
import { Bleeding } from '@/pixeldungeon/actors/buffs/Bleeding'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { bindLate, late } from '@/pixeldungeon/late'
import { AlbinoSprite } from '@/pixeldungeon/sprites/AlbinoSprite'
import type { Char } from '../Char'
import { Rat } from './Rat'

/** One rat in thirty: tougher, and half its bites draw blood. */
export class Albino extends Rat {
  constructor() {
    super()

    this.name = 'albino rat'
    this.spriteClass = AlbinoSprite

    this.HP = this.HT = 15
  }

  public override die(cause: unknown): void {
    super.die(cause)
    late.Badges.validateRare(this)
  }

  public override attackProc(enemy: Char, damage: number): number {
    if (Random.Int(2) === 0) {
      Buff.affect(enemy, Bleeding)?.set(damage)
    }

    return damage
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Albino', Albino)
bindLate('Albino', Albino)
