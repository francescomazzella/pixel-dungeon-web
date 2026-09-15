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

import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { Item } from '@/pixeldungeon/items/Item'
import { ItemSlot } from './ItemSlot'
import { Tag } from './Tag'

/** The blue tag showing what lies under the hero; tapping it picks it up. */
export class LootIndicator extends Tag {
  private slot!: ItemSlot

  private lastItem: Item | null = null
  private lastQuantity = 0

  constructor() {
    super(0x1f75cc)

    this.setSize(24, 22)

    this.visible = false
  }

  protected override createChildren(): void {
    super.createChildren()

    // Upstream's anonymous ItemSlot, as a class expression (see ItemSlot).
    this.slot = new (class extends ItemSlot {
      protected override onClick(): void {
        const hero = Dungeon.hero as Hero
        hero.handle(hero.pos)
      }
    })()
    this.slot.showParams(false)
    this.add(this.slot)
  }

  protected override layout(): void {
    super.layout()

    this.slot.setRect(this.x + 2, this.y + 3, this.width - 2, this.height - 6)
  }

  public override update(): void {
    const hero = Dungeon.hero as Hero
    if (hero.ready) {
      const heap = Dungeon.level.heaps.get(hero.pos)
      if (heap !== null && heap.type !== 'HIDDEN') {
        const item =
          heap.type === 'CHEST' || heap.type === 'MIMIC'
            ? ItemSlot.CHEST
            : heap.type === 'LOCKED_CHEST'
              ? ItemSlot.LOCKED_CHEST
              : heap.type === 'TOMB'
                ? ItemSlot.TOMB
                : heap.type === 'SKELETON'
                  ? ItemSlot.SKELETON
                  : (heap.peek() as Item)
        if (item !== this.lastItem || item.getQuantity() !== this.lastQuantity) {
          this.lastItem = item
          this.lastQuantity = item.getQuantity()

          this.slot.item(item)
          this.flash()
        }
        this.visible = true
      } else {
        this.lastItem = null
        this.visible = false
      }
    }

    this.slot.enable(this.visible && hero.ready)

    super.update()
  }
}
