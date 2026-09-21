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

import { skipped } from '@/java/notPorted'
import { registerClass } from '@/java/registry'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Char } from '@/pixeldungeon/actors/Char'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { FrozenCarpaccio } from '@/pixeldungeon/items/food/FrozenCarpaccio'
import { MysteryMeat } from '@/pixeldungeon/items/food/MysteryMeat'
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { Buff } from './Buff'
import { Burning } from './Burning'
import { FlavourBuff } from './FlavourBuff'
import { Paralysis } from './Paralysis'

/** Frozen solid: paralysed, and no longer on fire. */
export class Frost extends FlavourBuff {
  private static readonly DURATION = 5

  public override attachTo(target: Char): boolean {
    if (super.attachTo(target)) {
      target.paralysed = true
      Buff.detachFrom(target, Burning)

      if (target === (Dungeon.hero as Char | null)) {
        const hero = target as Hero
        let item = hero.belongings.randomUnequipped()
        if (item instanceof MysteryMeat) {
          item = item.detach(hero.belongings.backpack)
          const carpaccio = new FrozenCarpaccio()
          if (!carpaccio.collect(hero.belongings.backpack)) {
            Dungeon.level.drop(carpaccio, target.pos).sprite?.drop()
          }
        }
      }

      return true
    } else {
      return false
    }
  }

  public override detach(): void {
    const target = this.target
    super.detach()
    Paralysis.unfreeze(target)
  }

  public override icon(): number {
    return BuffIndicator.FROST
  }

  public override toString(): string {
    return 'Frozen'
  }

  public static duration(ch: Char): number {
    // Upstream shortens this by RingOfElements.Resistance.
    skipped('Frost.duration (needs RingOfElements)')
    return Frost.DURATION
  }
}

registerClass('com.watabou.pixeldungeon.actors.buffs.Frost', Frost)
