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

import { late } from '@/pixeldungeon/late'
import type { Bundle } from '@/watabou/utils/Bundle'
import type { Char } from '@/pixeldungeon/actors/Char'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Item } from '@/pixeldungeon/items/Item'

/**
 * A container of items — the backpack itself, and the pouches that go in it.
 */
export class Bag extends Item implements Iterable<Item> {
  public static readonly AC_OPEN = 'OPEN'

  public owner: Char | null = null

  public items: Item[] = []

  public size = 1

  constructor() {
    super()

    this.image = 11
    this.defaultAction = Bag.AC_OPEN
  }

  public override execute(hero: Hero, action: string = this.defaultAction): void {
    if (action === Bag.AC_OPEN) {
      // WndBag and GameScene come through `late`: the bags are items.
      late.GameScene.show(new late.WndBag(this, null, 'ALL', null))
    } else {
      super.execute(hero, action)
    }
  }

  public override collect(container: Bag | null = null): boolean {
    if (super.collect(container)) {
      if (container !== null) {
        this.owner = container.owner

        for (const item of [...container.items]) {
          if (this.grab(item)) {
            item.detachAll(container)
            item.collect(this)
          }
        }
      }

      late.Badges.validateAllBagsBought(this)

      return true
    } else {
      return false
    }
  }

  public override onDetach(): void {
    this.owner = null
  }

  public override isUpgradable(): boolean {
    return false
  }

  public override isIdentified(): boolean {
    return true
  }

  public override asBag(): Bag {
    return this
  }

  public clear(): void {
    this.items.length = 0
  }

  private static readonly ITEMS = 'inventory'

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(Bag.ITEMS, this.items)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    for (const item of bundle.getCollection(Bag.ITEMS)) {
      ;(item as Item).collect(this)
    }
  }

  public contains(item: Item): boolean {
    for (const i of this.items) {
      if (i === item) {
        return true
      }
      const bag = i.asBag()
      if (bag !== null && bag.contains(item)) {
        return true
      }
    }
    return false
  }

  public grab(_item: Item): boolean {
    return false
  }

  /** Upstream's `ItemIterator`: this bag's items, and those of any bag inside it. */
  public *[Symbol.iterator](): IterableIterator<Item> {
    for (const item of this.items) {
      yield item

      const bag = item.asBag()
      if (bag !== null) {
        yield* bag
      }
    }
  }
}
