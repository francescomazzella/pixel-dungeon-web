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

import { toInt } from '@/java/lang'
import { Heap } from '@/pixeldungeon/items/Heap'
import type { Item } from '@/pixeldungeon/items/Item'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { type Glowing, ItemSprite } from '@/pixeldungeon/sprites/ItemSprite'
import { ItemSlot } from '@/pixeldungeon/ui/ItemSlot'
import { Window } from '@/pixeldungeon/ui/Window'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { IconTitle } from './IconTitle'
import { text } from '@/pixeldungeon/content/Strings'

/** What the examine tool says about an item on the floor, or a chest, tomb or remains. */
export class WndInfoItem extends Window {
  private static get TXT_CHEST(): string {
    return text('windows.WndInfoItem.TXT_CHEST')
  }

  private static get TXT_LOCKED_CHEST(): string {
    return text('windows.WndInfoItem.TXT_LOCKED_CHEST')
  }

  private static get TXT_CRYSTAL_CHEST(): string {
    return text('windows.WndInfoItem.TXT_CRYSTAL_CHEST')
  }

  private static get TXT_TOMB(): string {
    return text('windows.WndInfoItem.TXT_TOMB')
  }

  private static get TXT_SKELETON(): string {
    return text('windows.WndInfoItem.TXT_SKELETON')
  }

  private static get TXT_WONT_KNOW(): string {
    return text('windows.WndInfoItem.TXT_WONT_KNOW')
  }

  private static readonly TXT_NEED_KEY = WndInfoItem.TXT_WONT_KNOW + ' But to open it you need a golden key.'
  private static get TXT_INSIDE(): string {
    return text('windows.WndInfoItem.TXT_INSIDE')
  }

  private static get TXT_OWNER(): string {
    return text('windows.WndInfoItem.TXT_OWNER')
  }

  private static get TXT_REMAINS(): string {
    return text('windows.WndInfoItem.TXT_REMAINS')
  }

  private static readonly GAP = 2

  private static readonly WIDTH = 120

  /** Upstream `WndInfoItem( Heap )` and `WndInfoItem( Item )`. */
  constructor(source: Heap | Item) {
    super()

    if (source instanceof Heap) {
      const heap = source
      if (heap.type === 'HEAP' || heap.type === 'FOR_SALE') {
        const item = heap.peek() as Item

        let color = WndInfoItem.TITLE_COLOR
        if (item.levelKnown) {
          if (item.getLevel() < 0) {
            color = ItemSlot.DEGRADED
          } else if (item.getLevel() > 0) {
            color = item.isBroken() ? ItemSlot.WARNING : ItemSlot.UPGRADED
          }
        }
        this.fillFields(item.getImage(), item.glowing(), color, item.toString(), item.info())
      } else {
        let title: string
        let info: string

        if (heap.type === 'CHEST' || heap.type === 'MIMIC') {
          title = WndInfoItem.TXT_CHEST
          info = WndInfoItem.TXT_WONT_KNOW
        } else if (heap.type === 'TOMB') {
          title = WndInfoItem.TXT_TOMB
          info = WndInfoItem.TXT_OWNER
        } else if (heap.type === 'SKELETON') {
          title = WndInfoItem.TXT_SKELETON
          info = WndInfoItem.TXT_REMAINS
        } else if (heap.type === 'CRYSTAL_CHEST') {
          title = WndInfoItem.TXT_CRYSTAL_CHEST
          info = Utils.format(WndInfoItem.TXT_INSIDE, Utils.indefinite((heap.peek() as Item).getName()))
        } else {
          title = WndInfoItem.TXT_LOCKED_CHEST
          info = WndInfoItem.TXT_NEED_KEY
        }

        this.fillFields(heap.image(), heap.glowing(), WndInfoItem.TITLE_COLOR, title, info)
      }
    } else {
      const item = source

      let color = WndInfoItem.TITLE_COLOR
      if (item.levelKnown) {
        if (item.getLevel() < 0 || item.isBroken()) {
          color = ItemSlot.DEGRADED
        } else if (item.getLevel() > 0) {
          color = ItemSlot.UPGRADED
        }
      }

      this.fillFields(item.getImage(), item.glowing(), color, item.toString(), item.info())
    }
  }

  private fillFields(
    image: number,
    glowing: Glowing | null,
    titleColor: number,
    title: string,
    info: string,
  ): void {
    const titlebar = new IconTitle()
    titlebar.icon(new ItemSprite(image, glowing))
    titlebar.label(Utils.capitalize(title), titleColor)
    titlebar.setRect(0, 0, WndInfoItem.WIDTH, 0)
    this.add(titlebar)

    const txtInfo = PixelScene.createMultiline(info, 6)
    txtInfo.maxWidth = WndInfoItem.WIDTH
    txtInfo.measure()
    txtInfo.x = titlebar.left()
    txtInfo.y = titlebar.bottom() + WndInfoItem.GAP
    this.add(txtInfo)

    this.resize(WndInfoItem.WIDTH, toInt(txtInfo.y + txtInfo.getHeight()))
  }
}
