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

/** Holds the scrolls -- and keeps them from burning. */
export class ScrollHolder extends Bag {
  constructor() {
    super()
    this.name = 'scroll holder'
    this.image = ItemSpriteSheet.HOLDER

    this.size = 12
  }

  /** Scroll comes through `late`: the scrolls reach the items. */
  public override grab(item: Item): boolean {
    return item instanceof late.Scroll
  }

  public override price(): number {
    return 50
  }

  public override info(): string {
    return (
      'You can place any number of scrolls into this tubular container. ' +
      'It saves room in your backpack and protects scrolls from fire.'
    )
  }
}

registerClass('com.watabou.pixeldungeon.items.bags.ScrollHolder', ScrollHolder)
bindLate('ScrollHolder', ScrollHolder)
