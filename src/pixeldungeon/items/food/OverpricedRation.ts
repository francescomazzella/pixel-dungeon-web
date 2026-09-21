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
import { Hunger } from '@/pixeldungeon/actors/buffs/Hunger'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { Food } from './Food'

/** What the shops sell: a smaller ration at a bigger price. */
export class OverpricedRation extends Food {
  constructor() {
    super()
    this.name = 'overpriced food ration'
    this.image = ItemSpriteSheet.OVERPRICED
    this.energy = Hunger.STARVING - Hunger.HUNGRY
    this.message = 'That food tasted ok.'
  }

  public override info(): string {
    return 'It looks exactly like a standard ration of food but smaller.'
  }

  public override price(): number {
    return 20 * this.quantity
  }
}

registerClass('com.watabou.pixeldungeon.items.food.OverpricedRation', OverpricedRation)
