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
import { Game } from '@/watabou/noosa/Game'
import { Statistics } from '@/pixeldungeon/Statistics'
import type { Ankh } from '@/pixeldungeon/items/Ankh'
import { bindLate, late } from '@/pixeldungeon/late'
import { InterlevelScene } from '@/pixeldungeon/scenes/InterlevelScene'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { ItemSprite } from '@/pixeldungeon/sprites/ItemSprite'
import { RedButton } from '@/pixeldungeon/ui/RedButton'
import { Window } from '@/pixeldungeon/ui/Window'
import { IconTitle } from './IconTitle'
import { text } from '@/pixeldungeon/content/Strings'

/**
 * The offer an ankh makes: spend it and wake on the same floor, or decline and
 * let the run be written to the rankings.
 *
 * It refuses the back button -- upstream overrides `onBackPressed` to do
 * nothing -- because there is no third answer.
 */
export class WndResurrect extends Window {
  private static get TXT_MESSAGE(): string {
    return text('windows.WndResurrect.TXT_MESSAGE')
  }

  private static get TXT_YES(): string {
    return text('windows.WndResurrect.TXT_YES')
  }

  private static get TXT_NO(): string {
    return text('windows.WndResurrect.TXT_NO')
  }

  private static readonly WIDTH = 120
  private static readonly BTN_HEIGHT = 20
  private static readonly GAP = 2

  public static instance: WndResurrect | null = null
  public static causeOfDeath: unknown = null

  constructor(ankh: Ankh, causeOfDeath: unknown) {
    super()

    WndResurrect.instance = this
    WndResurrect.causeOfDeath = causeOfDeath

    const titlebar = new IconTitle()
    titlebar.icon(new ItemSprite(ankh.getImage(), null))
    titlebar.label(ankh.toString())
    titlebar.setRect(0, 0, WndResurrect.WIDTH, 0)
    this.add(titlebar)

    const message = PixelScene.createMultiline(WndResurrect.TXT_MESSAGE, 6)
    message.maxWidth = WndResurrect.WIDTH
    message.measure()
    message.y = titlebar.bottom() + WndResurrect.GAP
    this.add(message)

    const wnd = this

    const btnYes = new (class extends RedButton {
      protected override onClick(): void {
        wnd.hide()

        Statistics.ankhsUsed++

        InterlevelScene.mode = 'RESURRECT'
        Game.switchScene(InterlevelScene)
      }
    })(WndResurrect.TXT_YES)
    btnYes.setRect(
      0,
      message.y + message.getHeight() + WndResurrect.GAP,
      WndResurrect.WIDTH,
      WndResurrect.BTN_HEIGHT,
    )
    this.add(btnYes)

    const btnNo = new (class extends RedButton {
      protected override onClick(): void {
        wnd.hide()

        // Both reached through `late`: Rankings sits above Dungeon, and
        // reallyDie is on Hero, which this window is reached from.
        late.Rankings.submit(false)
        late.Hero.reallyDie(WndResurrect.causeOfDeath)
      }
    })(WndResurrect.TXT_NO)
    btnNo.setRect(0, btnYes.bottom() + WndResurrect.GAP, WndResurrect.WIDTH, WndResurrect.BTN_HEIGHT)
    this.add(btnNo)

    this.resize(WndResurrect.WIDTH, toInt(btnNo.bottom()))
  }

  public override destroy(): void {
    super.destroy()
    WndResurrect.instance = null
  }

  /** Deliberately empty: the question has only two answers. */
  public override onBackPressed(): void {}
}

bindLate('WndResurrect', WndResurrect)
