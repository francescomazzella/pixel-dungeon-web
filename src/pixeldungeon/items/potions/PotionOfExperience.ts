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
// Importing the kind list here means anything that can build a potion has it
// loaded: Potion reads it through `late` to assign this game's colours.
import './PotionKinds'
import { Potion } from './Potion'

export class PotionOfExperience extends Potion {
  constructor() {
    super()
    this.name = 'Potion of Experience'
  }

  protected override apply(hero: Hero): void {
    this.setKnown()
    hero.earnExp(hero.maxExp() - hero.exp)
  }

  protected override isBeneficial(): boolean {
    return true
  }

  public override desc(): string {
    return 'The storied experiences of multitudes of battles reduced to liquid form, this draught will instantly raise your experience level.'
  }

  public override price(): number {
    return this.isKnown() ? 80 * this.getQuantity() : super.price()
  }
}

registerClass('com.watabou.pixeldungeon.items.potions.PotionOfExperience', PotionOfExperience)
