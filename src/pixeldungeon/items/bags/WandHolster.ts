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
import type { Wand } from '@/pixeldungeon/items/wands/Wand'
import { bindLate, late } from '@/pixeldungeon/late'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { Bag } from './Bag'

/** Holds the wands, which go on charging inside it. */
export class WandHolster extends Bag {
  constructor() {
    super()
    this.name = 'wand holster'
    this.image = ItemSpriteSheet.HOLSTER

    this.size = 12
  }

  /** Wand comes through `late`: the wands reach the items. */
  public override grab(item: Item): boolean {
    return item instanceof late.Wand
  }

  /** Picked up, every wand in it starts charging for its new owner. */
  public override collect(container: Bag | null = null): boolean {
    if (!super.collect(container)) {
      return false
    }

    if (this.owner !== null) {
      for (const item of this.items) {
        ;(item as Wand).charge(this.owner)
      }
    }
    return true
  }

  /** Dropped, they stop. */
  public override onDetach(): void {
    for (const item of this.items) {
      ;(item as Wand).stopCharging()
    }
  }

  public override price(): number {
    return 50
  }

  public override info(): string {
    return (
      'This slim holder is made of leather of some exotic animal. ' +
      `It allows to compactly carry up to ${this.size} wands.`
    )
  }
}

registerClass('com.watabou.pixeldungeon.items.bags.WandHolster', WandHolster)
bindLate('WandHolster', WandHolster)
