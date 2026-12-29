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
import { bindLate } from '@/pixeldungeon/late'
import { skipped } from '@/java/notPorted'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Speck } from '@/pixeldungeon/effects/Speck'
import type { Item } from '@/pixeldungeon/items/Item'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { InventoryScroll } from './InventoryScroll'
import { ScrollOfRemoveCurse } from './ScrollOfRemoveCurse'
import { text } from '@/pixeldungeon/content/Strings'

export class ScrollOfUpgrade extends InventoryScroll {
  private static get TXT_LOOKS_BETTER(): string {
    return text('items.scrolls.ScrollOfUpgrade.TXT_LOOKS_BETTER')
  }

  constructor() {
    super()
    this.useDef('items.scrolls.ScrollOfUpgrade')
    this.inventoryTitle = 'Select an item to upgrade'
    this.mode = 'UPGRADEABLE'
  }

  protected override onItemSelected(item: Item): void {
    ScrollOfRemoveCurse.uncurse(Dungeon.hero as Hero, item)
    if (item.isBroken()) {
      item.fix()
    } else {
      item.upgrade()
    }

    ScrollOfUpgrade.upgrade(ScrollOfUpgrade.reader())

    GLog.p(ScrollOfUpgrade.TXT_LOOKS_BETTER, item.getName())

    Badges.validateItemLevelAquired(item)
  }

  public static upgrade(hero: Hero): void {
    hero.sprite?.emitter()?.start(Speck.factory(Speck.UP), 0.2, 3)
  }
}

registerClass('com.watabou.pixeldungeon.items.scrolls.ScrollOfUpgrade', ScrollOfUpgrade)

// Level queues this on a quota through `late`; see late.ts.
bindLate('ScrollOfUpgrade', ScrollOfUpgrade)
