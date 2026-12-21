/*
 * Pixel Dungeon
 * Copyright (C) 2012-2015 Oleg Dolya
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
import type { Item } from '@/pixeldungeon/items/Item'
import { bindLate, late } from '@/pixeldungeon/late'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { Bag } from './Bag'

/** Holds the seeds, and only the seeds. */
export class SeedPouch extends Bag {
  constructor() {
    super()
    this.name = 'seed pouch'
    this.image = ItemSpriteSheet.POUCH

    this.size = 8
  }

  /** Plant.Seed comes through `late`: the plants reach the items. */
  public override grab(item: Item): boolean {
    return item instanceof late.PlantSeed
  }

  public override price(): number {
    return 50
  }

  public override info(): string {
    return 'This small velvet pouch allows you to store any number of seeds in it. Very convenient.'
  }
}

registerClass('com.watabou.pixeldungeon.items.bags.SeedPouch', SeedPouch)
bindLate('SeedPouch', SeedPouch)
