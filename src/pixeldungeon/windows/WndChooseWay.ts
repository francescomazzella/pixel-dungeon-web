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
import { type HeroSubClass, HeroSubClasses } from '@/pixeldungeon/actors/hero/HeroSubClass'
import type { TomeOfMastery } from '@/pixeldungeon/items/TomeOfMastery'
import { bindLate } from '@/pixeldungeon/late'
import { ItemSprite } from '@/pixeldungeon/sprites/ItemSprite'
import { HighlightedText } from '@/pixeldungeon/ui/HighlightedText'
import { RedButton } from '@/pixeldungeon/ui/RedButton'
import { Window } from '@/pixeldungeon/ui/Window'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { IconTitle } from './IconTitle'

const WIDTH = 120
const BTN_HEIGHT = 18
const GAP = 2

function title(way: HeroSubClass): string {
  return HeroSubClasses.title(way) ?? ''
}

/**
 * The Tome of Mastery's choice: both ways described, a button for each. A
 * hero who already has one way is offered only the other, as a respec.
 *
 * Upstream has two constructors, `( tome, way1, way2 )` and `( tome, way )`;
 * this one takes an optional second way.
 */
export class WndChooseWay extends Window {
  constructor(tome: TomeOfMastery, way1: HeroSubClass, way2?: HeroSubClass) {
    super()

    const wnd = this

    if (way2 === undefined) {
      const way = way1
      const TXT_REMASTERY = 'Do you want to respec into %s?'
      const TXT_OK = 'Yes, I want to respec'
      const TXT_CANCEL = 'Maybe later'

      const bottom = this.createCommonStuff(
        tome,
        HeroSubClasses.desc(way) + '\n\n' + Utils.format(TXT_REMASTERY, Utils.indefinite(title(way))),
      )

      const btnWay = new (class extends RedButton {
        protected override onClick(): void {
          wnd.hide()
          tome.choose(way)
        }
      })(TXT_OK)
      btnWay.setRect(0, bottom + GAP, WIDTH, BTN_HEIGHT)
      this.add(btnWay)

      const btnCancel = new (class extends RedButton {
        protected override onClick(): void {
          wnd.hide()
        }
      })(TXT_CANCEL)
      btnCancel.setRect(0, btnWay.bottom() + GAP, WIDTH, BTN_HEIGHT)
      this.add(btnCancel)

      this.resize(WIDTH, toInt(btnCancel.bottom()))
      return
    }

    const TXT_MASTERY = 'Which way will you follow?'
    const TXT_CANCEL = "I'll decide later"

    const bottom = this.createCommonStuff(
      tome,
      HeroSubClasses.desc(way1) + '\n\n' + HeroSubClasses.desc(way2) + '\n\n' + TXT_MASTERY,
    )

    const btnWay1 = new (class extends RedButton {
      protected override onClick(): void {
        wnd.hide()
        tome.choose(way1)
      }
    })(Utils.capitalize(title(way1)))
    btnWay1.setRect(0, bottom + GAP, (WIDTH - GAP) / 2, BTN_HEIGHT)
    this.add(btnWay1)

    const btnWay2 = new (class extends RedButton {
      protected override onClick(): void {
        wnd.hide()
        tome.choose(way2)
      }
    })(Utils.capitalize(title(way2)))
    btnWay2.setRect(btnWay1.right() + GAP, btnWay1.top(), btnWay1.getWidth(), BTN_HEIGHT)
    this.add(btnWay2)

    const btnCancel = new (class extends RedButton {
      protected override onClick(): void {
        wnd.hide()
      }
    })(TXT_CANCEL)
    btnCancel.setRect(0, btnWay2.bottom() + GAP, WIDTH, BTN_HEIGHT)
    this.add(btnCancel)

    this.resize(WIDTH, toInt(btnCancel.bottom()))
  }

  private createCommonStuff(tome: TomeOfMastery, text: string): number {
    const titlebar = new IconTitle()
    titlebar.icon(new ItemSprite(tome.getImage(), null))
    titlebar.label(tome.getName())
    titlebar.setRect(0, 0, WIDTH, 0)
    this.add(titlebar)

    const hl = new HighlightedText(6)
    hl.text(text, WIDTH)
    hl.setPos(titlebar.left(), titlebar.bottom() + GAP)
    this.add(hl)

    return hl.bottom()
  }
}

bindLate('WndChooseWay', WndChooseWay)
