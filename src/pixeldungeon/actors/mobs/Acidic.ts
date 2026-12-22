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
import { bindLate, late } from '@/pixeldungeon/late'
import { AcidicSprite } from '@/pixeldungeon/sprites/AcidicSprite'
import type { Char } from '../Char'
import { Scorpio } from './Scorpio'

/** One scorpio in thirty: striking it splashes the striker with acid. */
export class Acidic extends Scorpio {
  constructor() {
    super()

    this.name = 'acidic scorpio'
    this.spriteClass = AcidicSprite
  }

  public override defenseProc(enemy: Char, damage: number): number {
    const dmg = Random.IntRange(0, damage)
    if (dmg > 0) {
      enemy.damage(dmg, this)
    }

    return super.defenseProc(enemy, damage)
  }

  public override die(cause: unknown): void {
    super.die(cause)
    late.Badges.validateRare(this)
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Acidic', Acidic)
bindLate('Acidic', Acidic)
