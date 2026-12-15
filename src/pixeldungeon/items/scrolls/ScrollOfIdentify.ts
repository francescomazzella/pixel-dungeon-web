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

import { Badges } from '@/pixeldungeon/Badges'
import { registerClass } from '@/java/registry'
import { skipped } from '@/java/notPorted'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Identification } from '@/pixeldungeon/effects/Identification'
import { Item } from '@/pixeldungeon/items/Item'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { InventoryScroll } from './InventoryScroll'

export class ScrollOfIdentify extends InventoryScroll {
  constructor() {
    super()
    this.name = 'Scroll of Identify'
    this.inventoryTitle = 'Select an item to identify'
    this.mode = 'UNIDENTIFED'
  }

  protected override onItemSelected(item: Item): void {
    const sprite = (Item.curUser as Hero).sprite
    sprite?.parent?.add(new Identification(sprite.center().offset(0, -16)))

    item.identify()
    GLog.i('It is ' + item)

    Badges.validateItemLevelAquired(item)
  }

  public override desc(): string {
    return 'Permanently reveals all of the secrets of a single item.'
  }

  public override price(): number {
    return this.isKnown() ? 30 * this.quantity : super.price()
  }
}

registerClass('com.watabou.pixeldungeon.items.scrolls.ScrollOfIdentify', ScrollOfIdentify)
