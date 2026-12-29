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
import type { NinePatch } from '@/watabou/noosa/NinePatch'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Component } from '@/watabou/noosa/ui/Component'
import { Assets } from '@/pixeldungeon/Assets'
import { Chrome } from '@/pixeldungeon/Chrome'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { Blacksmith } from '@/pixeldungeon/actors/mobs/npcs/Blacksmith'
import type { Item } from '@/pixeldungeon/items/Item'
import { late } from '@/pixeldungeon/late'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { ItemSlot } from '@/pixeldungeon/ui/ItemSlot'
import { RedButton } from '@/pixeldungeon/ui/RedButton'
import { Window } from '@/pixeldungeon/ui/Window'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { IconTitle } from './IconTitle'
import type { WndBagListener } from './WndBag'
import { WndMessage } from './WndMessage'
import { text } from '@/pixeldungeon/content/Strings'

const BTN_SIZE = 36
const GAP = 2
const BTN_GAP = 10
const WIDTH = 116

const TXT_PROMPT = (): string => text('windows.WndBlacksmith.TXT_PROMPT')
const TXT_SELECT = (): string => text('windows.WndBlacksmith.TXT_SELECT')
const TXT_REFORGE = (): string => text('windows.WndBlacksmith.TXT_REFORGE')

/**
 * The troll's reward: pick two items of the same kind, and he melts the worse
 * into the better, which comes out a level higher.
 */
export class WndBlacksmith extends Window {
  private btnPressed: ItemButton | null = null
  private readonly btnItem1: ItemButton
  private readonly btnItem2: ItemButton
  private readonly btnReforge: RedButton

  constructor(troll: Blacksmith, _hero: Hero) {
    super()

    const titlebar = new IconTitle()
    titlebar.icon(troll.createSprite())
    titlebar.label(Utils.capitalize(troll.name))
    titlebar.setRect(0, 0, WIDTH, 0)
    this.add(titlebar)

    const message = PixelScene.createMultiline(TXT_PROMPT(), 6)
    message.maxWidth = WIDTH
    message.measure()
    message.y = titlebar.bottom() + GAP
    this.add(message)

    const wnd = this

    this.btnItem1 = new (class extends ItemButton {
      protected override onClick(): void {
        wnd.btnPressed = wnd.btnItem1
        GameScene.selectItem(wnd.itemSelector, 'UPGRADEABLE', TXT_SELECT())
      }
    })()
    this.btnItem1.setRect(
      (WIDTH - BTN_GAP) / 2 - BTN_SIZE,
      message.y + message.getHeight() + BTN_GAP,
      BTN_SIZE,
      BTN_SIZE,
    )
    this.add(this.btnItem1)

    this.btnItem2 = new (class extends ItemButton {
      protected override onClick(): void {
        wnd.btnPressed = wnd.btnItem2
        GameScene.selectItem(wnd.itemSelector, 'UPGRADEABLE', TXT_SELECT())
      }
    })()
    this.btnItem2.setRect(this.btnItem1.right() + BTN_GAP, this.btnItem1.top(), BTN_SIZE, BTN_SIZE)
    this.add(this.btnItem2)

    this.btnReforge = new (class extends RedButton {
      protected override onClick(): void {
        const item1 = wnd.btnItem1.item
        const item2 = wnd.btnItem2.item
        if (item1 !== null && item2 !== null) {
          late.Blacksmith.upgrade(item1, item2)
        }
        wnd.hide()
      }
    })(TXT_REFORGE())
    this.btnReforge.enable(false)
    this.btnReforge.setRect(0, this.btnItem1.bottom() + BTN_GAP, WIDTH, 20)
    this.add(this.btnReforge)

    this.resize(WIDTH, toInt(this.btnReforge.bottom()))
  }

  protected readonly itemSelector: WndBagListener = {
    onSelect: (item: Item | null): void => {
      if (item === null || this.btnPressed === null) {
        return
      }

      this.btnPressed.setItem(item)

      const item1 = this.btnItem1.item
      const item2 = this.btnItem2.item
      if (item1 !== null && item2 !== null) {
        // Blacksmith comes through `late`: the troll reaches this window.
        const result = late.Blacksmith.verify(item1, item2)
        if (result !== null) {
          GameScene.show(new WndMessage(result))
          this.btnReforge.enable(false)
        } else {
          this.btnReforge.enable(true)
        }
      }
    },
  }
}

/** Upstream `WndBlacksmith.ItemButton`: a framed slot showing the item picked. */
export class ItemButton extends Component {
  protected bg!: NinePatch
  protected slot!: ItemSlot

  public item: Item | null = null

  protected override createChildren(): void {
    super.createChildren()

    this.bg = Chrome.get('BUTTON') as NinePatch
    this.add(this.bg)

    const button = this
    this.slot = new (class extends ItemSlot {
      protected override onTouchDown(): void {
        button.bg.brightness(1.2)
        Sample.INSTANCE.play(Assets.SND_CLICK)
      }

      protected override onTouchUp(): void {
        button.bg.resetColor()
      }

      protected override onClick(): void {
        button.onClick()
      }
    })()
    this.add(this.slot)
  }

  protected onClick(): void {}

  protected override layout(): void {
    super.layout()

    this.bg.x = this.x
    this.bg.y = this.y
    this.bg.size(this.width, this.height)

    this.slot.setRect(this.x + 2, this.y + 2, this.width - 4, this.height - 4)
  }

  /** Upstream `item( Item )`; the field keeps the plain name. */
  public setItem(item: Item): void {
    this.item = item
    this.slot.item(item)
  }
}
