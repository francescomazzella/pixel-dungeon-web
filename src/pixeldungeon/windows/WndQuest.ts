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
import { PixelDungeon } from '@/pixeldungeon/PixelDungeon'
import type { NPC } from '@/pixeldungeon/actors/mobs/npcs/NPC'
import { HighlightedText } from '@/pixeldungeon/ui/HighlightedText'
import { RedButton } from '@/pixeldungeon/ui/RedButton'
import { Window } from '@/pixeldungeon/ui/Window'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { IconTitle } from './IconTitle'

const WIDTH_P = 120
const WIDTH_L = 144
const BTN_HEIGHT = 20
const GAP = 2

/**
 * What an NPC says, with its portrait over it and any choices it offers
 * beneath. Subclasses answer a choice by overriding `onSelect`.
 */
export class WndQuest extends Window {
  constructor(questgiver: NPC, text: string, ...options: string[]) {
    super()

    const width = PixelDungeon.landscape() ? WIDTH_L : WIDTH_P

    const titlebar = new IconTitle(questgiver.createSprite(), Utils.capitalize(questgiver.name))
    titlebar.setRect(0, 0, width, 0)
    this.add(titlebar)

    const hl = new HighlightedText(6)
    hl.text(text, width)
    hl.setPos(titlebar.left(), titlebar.bottom() + GAP)
    this.add(hl)

    if (options.length === 0) {
      this.resize(width, toInt(hl.bottom()))
      return
    }

    let pos = hl.bottom()
    const wnd = this
    options.forEach((option, index) => {
      pos += GAP
      const btn = new (class extends RedButton {
        protected override onClick(): void {
          wnd.hide()
          wnd.onSelect(index)
        }
      })(option)
      btn.setRect(0, pos, width, BTN_HEIGHT)
      this.add(btn)
      pos += BTN_HEIGHT
    })

    this.resize(width, toInt(pos))
  }

  protected onSelect(_index: number): void {}
}
