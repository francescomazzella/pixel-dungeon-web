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

import { Sample } from '@/watabou/noosa/audio/Sample'
import { Assets } from '@/pixeldungeon/Assets'
import { Invisibility } from '@/pixeldungeon/actors/buffs/Invisibility'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Item } from '@/pixeldungeon/items/Item'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import type { WndBagListener, WndBagMode } from '@/pixeldungeon/windows/WndBag'
import { WndOptions } from '@/pixeldungeon/windows/WndOptions'
import { Scroll } from './Scroll'
import { text } from '@/pixeldungeon/content/Strings'

/** A scroll that is read at an item: pick one from the pack, and it acts on that. */
export abstract class InventoryScroll extends Scroll {
  protected inventoryTitle = 'Select an item'
  protected mode: WndBagMode = 'ALL'

  private static get TXT_WARNING(): string {
    return text('items.scrolls.InventoryScroll.TXT_WARNING')
  }

  private static get TXT_YES(): string {
    return text('items.scrolls.InventoryScroll.TXT_YES')
  }

  private static get TXT_NO(): string {
    return text('items.scrolls.InventoryScroll.TXT_NO')
  }

  protected override doRead(): void {
    if (!this.isKnown()) {
      this.setKnown()
      InventoryScroll.identifiedByUse = true
    } else {
      InventoryScroll.identifiedByUse = false
    }

    GameScene.selectItem(InventoryScroll.itemSelector, this.mode, this.inventoryTitle)
  }

  private confirmCancelation(): void {
    const scroll = this
    GameScene.show(
      new (class extends WndOptions {
        protected override onSelect(index: number): void {
          switch (index) {
            case 0:
              ;(Item.curUser as Hero).spendAndNext(Scroll.TIME_TO_READ)
              InventoryScroll.identifiedByUse = false
              break
            case 1:
              GameScene.selectItem(InventoryScroll.itemSelector, scroll.mode, scroll.inventoryTitle)
              break
          }
        }

        public override onBackPressed(): void {}
      })(this.getName(), InventoryScroll.TXT_WARNING, InventoryScroll.TXT_YES, InventoryScroll.TXT_NO),
    )
  }

  protected abstract onItemSelected(item: Item): void

  /** Upstream reads `curUser`, a protected static on Item; subclasses here reach it through this. */
  protected static reader(): Hero {
    return Item.curUser as Hero
  }

  protected static identifiedByUse = false

  protected static readonly itemSelector: WndBagListener = {
    onSelect(item: Item | null): void {
      const scroll = Item.curItem as InventoryScroll
      if (item !== null) {
        scroll.onItemSelected(item)
        scroll.readAnimation()

        Sample.INSTANCE.play(Assets.SND_READ)
        Invisibility.dispel()
      } else if (InventoryScroll.identifiedByUse) {
        scroll.confirmCancelation()
      } else {
        scroll.collect((Item.curUser as Hero).belongings.backpack)
      }
    },
  }
}
