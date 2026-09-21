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
import { bindLate } from '@/pixeldungeon/late'
import { Hunger } from '@/pixeldungeon/actors/buffs/Hunger'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { Food } from './Food'
import type { MysteryMeat } from './MysteryMeat'

/** Mystery meat that went through fire: safe to eat. */
export class ChargrilledMeat extends Food {
  constructor() {
    super()
    this.name = 'chargrilled meat'
    this.image = ItemSpriteSheet.STEAK
    this.energy = Hunger.STARVING - Hunger.HUNGRY
  }

  public override info(): string {
    return 'It looks like a decent steak.'
  }

  public override price(): number {
    return 5 * this.quantity
  }

  public static cook(ingredient: MysteryMeat): Food {
    const result = new ChargrilledMeat()
    result.quantity = ingredient.getQuantity()
    return result
  }
}

registerClass('com.watabou.pixeldungeon.items.food.ChargrilledMeat', ChargrilledMeat)

// Heap reaches this through `late`; see late.ts.
bindLate('ChargrilledMeat', ChargrilledMeat)
