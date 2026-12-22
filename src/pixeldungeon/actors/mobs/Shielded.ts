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
import { bindLate, late } from '@/pixeldungeon/late'
import { ShieldedSprite } from '@/pixeldungeon/sprites/ShieldedSprite'
import { Brute } from './Brute'

/** One brute in thirty, behind a shield: hard to hit, and it turns most of a blow. */
export class Shielded extends Brute {
  constructor() {
    super()

    this.name = 'shielded brute'
    this.spriteClass = ShieldedSprite

    this.defenseSkillBase = 20
  }

  public override dr(): number {
    return 10
  }

  public override defenseVerb(): string {
    return 'blocked'
  }

  public override die(cause: unknown): void {
    super.die(cause)
    late.Badges.validateRare(this)
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Shielded', Shielded)
bindLate('Shielded', Shielded)
