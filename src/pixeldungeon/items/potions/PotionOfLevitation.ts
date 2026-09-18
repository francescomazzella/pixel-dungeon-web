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
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Levitation } from '@/pixeldungeon/actors/buffs/Levitation'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Potion } from './Potion'

export class PotionOfLevitation extends Potion {
  constructor() {
    super()
    this.name = 'Potion of Levitation'
  }

  protected override apply(hero: Hero): void {
    this.setKnown()
    Buff.affectFor(hero, Levitation, Levitation.DURATION)
    GLog.i('You float into the air!')
  }

  protected override isBeneficial(): boolean {
    return true
  }

  public override desc(): string {
    return (
      'Drinking this curious liquid will cause you to hover in the air, able to drift effortlessly over traps. ' +
      'Flames and gases fill the air, however, and cannot be bypassed while airborne.'
    )
  }

  public override price(): number {
    return this.isKnown() ? 35 * this.getQuantity() : super.price()
  }
}

registerClass('com.watabou.pixeldungeon.items.potions.PotionOfLevitation', PotionOfLevitation)
