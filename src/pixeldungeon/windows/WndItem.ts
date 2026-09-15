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
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { Item } from '@/pixeldungeon/items/Item'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { ItemSprite } from '@/pixeldungeon/sprites/ItemSprite'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { IconTitle } from './IconTitle'
import { ItemSlot } from '@/pixeldungeon/ui/ItemSlot'
import { RedButton } from '@/pixeldungeon/ui/RedButton'
import { Window } from '@/pixeldungeon/ui/Window'
import type { WndBag } from './WndBag'

/**
 * An item's name, description and one button per action, opened from the
 * backpack.
 */
export class WndItem extends Window {
  private static readonly BUTTON_WIDTH = 36
  private static readonly BUTTON_HEIGHT = 16

  private static readonly GAP = 2

  private static readonly WIDTH = 120

  constructor(owner: WndBag | null, item: Item) {
    super()

    const titlebar = new IconTitle()
    titlebar.icon(new ItemSprite(item.getImage(), item.glowing()))
    titlebar.label(Utils.capitalize(item.toString()))
    if (item.isUpgradable() && item.levelKnown) {
      titlebar.setHealth(item.getDurability() / item.maxDurability())
    }
    titlebar.setRect(0, 0, WndItem.WIDTH, 0)
    this.add(titlebar)

    if (item.levelKnown) {
      if (item.getLevel() < 0) {
        titlebar.color(ItemSlot.DEGRADED)
      } else if (item.getLevel() > 0) {
        titlebar.color(item.isBroken() ? ItemSlot.WARNING : ItemSlot.UPGRADED)
      }
    }

    const info = PixelScene.createMultiline(item.info(), 6)
    info.maxWidth = WndItem.WIDTH
    info.measure()
    info.x = titlebar.left()
    info.y = titlebar.bottom() + WndItem.GAP
    this.add(info)

    let y = info.y + info.getHeight() + WndItem.GAP
    let x = 0

    const hero = Dungeon.hero as Hero
    if (hero.isAlive() && owner !== null) {
      const wnd = this
      for (const action of item.actions(hero)) {
        // Upstream's anonymous RedButton, one per action.
        const btn = new (class extends RedButton {
          protected override onClick(): void {
            item.execute(hero, action)
            wnd.hide()
            owner.hide()
          }
        })(action)
        btn.setSize(Math.max(WndItem.BUTTON_WIDTH, btn.reqWidth()), WndItem.BUTTON_HEIGHT)
        if (x + btn.getWidth() > WndItem.WIDTH) {
          x = 0
          y += WndItem.BUTTON_HEIGHT + WndItem.GAP
        }
        btn.setPos(x, y)
        this.add(btn)

        if (action === item.defaultAction) {
          btn.textColor(Window.TITLE_COLOR)
        }

        x += btn.getWidth() + WndItem.GAP
      }
    }

    this.resize(WndItem.WIDTH, toInt(y + (x > 0 ? WndItem.BUTTON_HEIGHT : 0)))
  }
}
