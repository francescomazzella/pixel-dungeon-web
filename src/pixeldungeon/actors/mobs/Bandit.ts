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
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Blindness } from '@/pixeldungeon/actors/buffs/Blindness'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { bindLate, late } from '@/pixeldungeon/late'
import { BanditSprite } from '@/pixeldungeon/sprites/BanditSprite'
import { Thief } from './Thief'

/**
 * One thief in thirty: whoever he robs is left blinded.
 *
 * Upstream also declares a `public Item item` here, which hides the Thief's
 * own and is never read; TypeScript has no field hiding, so it is left out.
 */
export class Bandit extends Thief {
  constructor() {
    super()

    this.name = 'crazy bandit'
    this.spriteClass = BanditSprite
  }

  protected override steal(hero: Hero): boolean {
    if (super.steal(hero)) {
      Buff.prolong(hero, Blindness, Random.IntBetween(5, 12))
      Dungeon.observe()

      return true
    } else {
      return false
    }
  }

  public override die(cause: unknown): void {
    super.die(cause)
    late.Badges.validateRare(this)
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Bandit', Bandit)
bindLate('Bandit', Bandit)
