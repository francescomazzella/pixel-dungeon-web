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

import { BitmapText } from '@/watabou/noosa/BitmapText'
import type { Image } from '@/watabou/noosa/Image'
import { Component } from '@/watabou/noosa/ui/Component'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { type Feature, Journal } from '@/pixeldungeon/Journal'
import { PixelDungeon } from '@/pixeldungeon/PixelDungeon'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { Icons } from '@/pixeldungeon/ui/Icons'
import { ScrollPane } from '@/pixeldungeon/ui/ScrollPane'
import { Window } from '@/pixeldungeon/ui/Window'
import { text } from '@/pixeldungeon/content/Strings'

const WIDTH = 112
const HEIGHT_P = 160
const HEIGHT_L = 144

const ITEM_HEIGHT = 18

const TXT_TITLE = (): string => text('windows.WndJournal.TXT_TITLE')

/** The features the hero has found -- wells, the pot, the altar -- deepest first. */
export class WndJournal extends Window {
  private txtTitle: BitmapText
  private list: ScrollPane

  constructor() {
    super()
    this.resize(WIDTH, PixelDungeon.landscape() ? HEIGHT_L : HEIGHT_P)

    this.txtTitle = PixelScene.createText(TXT_TITLE(), 9)
    this.txtTitle.hardlightColor(Window.TITLE_COLOR)
    this.txtTitle.measure()
    this.txtTitle.x = PixelScene.align(PixelScene.uiCamera, (WIDTH - this.txtTitle.getWidth()) / 2)
    this.add(this.txtTitle)

    const content = new Component()

    Journal.records.sort((a, b) => a.compareTo(b))

    let pos = 0
    for (const rec of Journal.records) {
      const item = new ListItem(rec.feature, rec.depth)
      item.setRect(0, pos, WIDTH, ITEM_HEIGHT)
      content.add(item)

      pos += item.getHeight()
    }

    content.setSize(WIDTH, pos)

    this.list = new ScrollPane(content)
    this.add(this.list)

    this.list.setRect(0, this.txtTitle.getHeight(), WIDTH, this.height - this.txtTitle.getHeight())
  }
}

/** One feature: its name, and the depth it is on, picked out when it is this one. */
class ListItem extends Component {
  private feature!: BitmapText
  private depth!: BitmapText

  private icon!: Image

  constructor(f: Feature, d: number) {
    super()

    this.feature.setText(Journal.desc(f))
    this.feature.measure()

    this.depth.setText(String(d))
    this.depth.measure()

    if (d === Dungeon.depth) {
      this.feature.hardlightColor(Window.TITLE_COLOR)
      this.depth.hardlightColor(Window.TITLE_COLOR)
    }
  }

  protected override createChildren(): void {
    this.feature = PixelScene.createText(null, 9)
    this.add(this.feature)

    this.depth = new BitmapText('', PixelScene.font1x)
    this.add(this.depth)

    this.icon = Icons.get('DEPTH')
    this.add(this.icon)
  }

  protected override layout(): void {
    this.icon.x = this.width - this.icon.width

    this.depth.x = this.icon.x - 1 - this.depth.getWidth()
    this.depth.y = PixelScene.alignUI(this.y + (this.height - this.depth.getHeight()) / 2)

    this.icon.y = this.depth.y - 1

    this.feature.y = PixelScene.alignUI(this.depth.y + this.depth.baseLine() - this.feature.baseLine())
  }
}
