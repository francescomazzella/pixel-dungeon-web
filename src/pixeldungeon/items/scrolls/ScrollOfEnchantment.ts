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

import { Weapon } from '@/pixeldungeon/items/weapon/Weapon'
import { Enchanting } from '@/pixeldungeon/effects/Enchanting'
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

/**
 * PARTIAL PORT: the enchantments and glyphs packages are not ported, so the
 * item is uncursed and repaired as upstream does but gains no enchantment.
 */
export class ScrollOfEnchantment extends InventoryScroll {
  private static readonly TXT_GLOWS = 'your %s glows in the dark'

  constructor() {
    super()
    this.name = 'Scroll of Enchantment'
    this.inventoryTitle = 'Select an enchantable item'
    this.mode = 'ENCHANTABLE'
  }

  protected override onItemSelected(item: Item): void {
    ScrollOfRemoveCurse.uncurse(Dungeon.hero as Hero, item)

    // Upstream: `((Weapon)item).enchant()` or `((Armor)item).inscribe()`.
    if (item instanceof Weapon) {
      item.enchant()
    } else {
      // The armour half needs the glyphs, which are not ported.
      skipped('ScrollOfEnchantment inscribe (needs the glyphs)')
    }

    item.fix()

    ScrollOfEnchantment.reader().sprite?.emitter()?.start(Speck.factory(Speck.LIGHT), 0.1, 5)
    Enchanting.show(ScrollOfEnchantment.reader(), item)
    GLog.w(ScrollOfEnchantment.TXT_GLOWS, item.getName())
  }

  public override desc(): string {
    return 'This scroll is able to imbue a weapon or an armor with a random enchantment, granting it a special power.'
  }
}

registerClass('com.watabou.pixeldungeon.items.scrolls.ScrollOfEnchantment', ScrollOfEnchantment)

// Level queues this on a quota through `late`; see late.ts.
bindLate('ScrollOfEnchantment', ScrollOfEnchantment)
