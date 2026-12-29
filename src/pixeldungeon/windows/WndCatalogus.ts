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

import type { NoArgType } from '@/java/lang'
import type { BitmapText } from '@/watabou/noosa/BitmapText'
import { Component } from '@/watabou/noosa/ui/Component'
import { PixelDungeon } from '@/pixeldungeon/PixelDungeon'
import type { Item } from '@/pixeldungeon/items/Item'
import { late } from '@/pixeldungeon/late'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { ItemSprite } from '@/pixeldungeon/sprites/ItemSprite'
import { ScrollPane } from '@/pixeldungeon/ui/ScrollPane'
import { Window } from '@/pixeldungeon/ui/Window'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { WndInfoItem } from './WndInfoItem'
import { LabeledTab, WndTabbed } from './WndTabbed'
import { text } from '@/pixeldungeon/content/Strings'

const WIDTH_P = 112
const HEIGHT_P = 160

const WIDTH_L = 128
const HEIGHT_L = 128

const ITEM_HEIGHT = 18

const TAB_WIDTH = 50

const TXT_POTIONS = (): string => text('windows.WndCatalogus.TXT_POTIONS')
const TXT_SCROLLS = (): string => text('windows.WndCatalogus.TXT_SCROLLS')
const TXT_TITLE = (): string => text('windows.WndCatalogus.TXT_TITLE')

/**
 * Every potion and scroll, the identified ones first: a tap on a known one
 * opens its description.
 *
 * Potion and Scroll come through `late`: the toolbar opens this window, and
 * the scene's toolbar sits above the items in the import graph.
 */
export class WndCatalogus extends WndTabbed {
  private txtTitle: BitmapText
  private list: ScrollPane

  private items: ListItem[] = []

  /** Which tab the window opens on; it remembers the last one. */
  private static showPotions = true

  constructor() {
    super()

    if (PixelDungeon.landscape()) {
      this.resize(WIDTH_L, HEIGHT_L)
    } else {
      this.resize(WIDTH_P, HEIGHT_P)
    }

    this.txtTitle = PixelScene.createText(TXT_TITLE(), 9)
    this.txtTitle.hardlightColor(Window.TITLE_COLOR)
    this.txtTitle.measure()
    this.add(this.txtTitle)

    const wnd = this
    this.list = new (class extends ScrollPane {
      public override onClick(x: number, y: number): void {
        for (const item of wnd.items) {
          if (item.onClickAt(x, y)) {
            break
          }
        }
      }
    })(new Component())
    this.add(this.list)
    this.list.setRect(0, this.txtTitle.getHeight(), this.width, this.height - this.txtTitle.getHeight())

    const showPotions = WndCatalogus.showPotions
    const tabs = [
      new (class extends LabeledTab {
        public override select(value: boolean): void {
          super.select(value)
          WndCatalogus.showPotions = value
          wnd.updateList()
        }
      })(this, TXT_POTIONS()),
      new (class extends LabeledTab {
        public override select(value: boolean): void {
          super.select(value)
          WndCatalogus.showPotions = !value
          wnd.updateList()
        }
      })(this, TXT_SCROLLS()),
    ]
    // Sized before they are added, as upstream: adding places each tab
    // after the one before it.
    for (const tab of tabs) {
      tab.setSize(TAB_WIDTH, this.tabHeight())
      this.addTab(tab)
    }

    this.selectIndex(showPotions ? 0 : 1)
  }

  private updateList(): void {
    // Upstream formats a title with no placeholder, so it stays "Catalogus".
    this.txtTitle.setText(Utils.format(TXT_TITLE(), WndCatalogus.showPotions ? TXT_POTIONS() : TXT_SCROLLS()))
    this.txtTitle.measure()
    this.txtTitle.x = PixelScene.align(PixelScene.uiCamera, (this.width - this.txtTitle.getWidth()) / 2)

    this.items.length = 0

    const content = this.list.getContent()
    content.clear()
    this.list.scrollTo(0, 0)

    let pos = 0
    const known: Iterable<NoArgType<Item>> = WndCatalogus.showPotions
      ? late.Potion.getKnown()
      : late.Scroll.getKnown()
    const unknown: Iterable<NoArgType<Item>> = WndCatalogus.showPotions
      ? late.Potion.getUnknown()
      : late.Scroll.getUnknown()
    for (const itemClass of [...known, ...unknown]) {
      const item = new ListItem(itemClass)
      item.setRect(0, pos, this.width, ITEM_HEIGHT)
      content.add(item)
      this.items.push(item)

      pos += item.getHeight()
    }

    content.setSize(this.width, pos)
    this.list.setSize(this.list.getWidth(), this.list.getHeight())
  }
}

/** One kind: its picture and name if known, a blank and its true name greyed out if not. */
class ListItem extends Component {
  private item: Item
  private identified: boolean

  private sprite!: ItemSprite
  private label!: BitmapText

  constructor(cl: NoArgType<Item>) {
    super()

    this.item = new cl()
    if ((this.identified = this.item.isIdentified())) {
      this.sprite.view(this.item.getImage(), null)
      this.label.setText(this.item.getName())
    } else {
      this.sprite.view(127, null)
      this.label.setText(this.item.trueName())
      this.label.hardlightColor(0xcccccc)
    }
  }

  protected override createChildren(): void {
    this.sprite = new ItemSprite()
    this.add(this.sprite)

    this.label = PixelScene.createText(null, 8)
    this.add(this.label)
  }

  protected override layout(): void {
    this.sprite.y = PixelScene.alignUI(this.y + (this.height - this.sprite.height) / 2)

    this.label.x = this.sprite.x + this.sprite.width
    this.label.y = PixelScene.alignUI(this.y + (this.height - this.label.baseLine()) / 2)
  }

  /** Upstream `onClick( float, float )`. */
  public onClickAt(x: number, y: number): boolean {
    if (this.identified && this.inside(x, y)) {
      GameScene.show(new WndInfoItem(this.item))
      return true
    } else {
      return false
    }
  }
}
