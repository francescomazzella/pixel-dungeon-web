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
import { Challenges } from '@/pixeldungeon/Challenges'
import { PixelDungeon } from '@/pixeldungeon/PixelDungeon'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { CheckBox } from '@/pixeldungeon/ui/CheckBox'
import { Window } from '@/pixeldungeon/ui/Window'

/**
 * The challenge list: editable from the hero picker, read-only once a run has
 * started. Ticking boxes here is what sets `Dungeon.challenges`.
 */
export class WndChallenges extends Window {
  private static readonly WIDTH = 108
  private static readonly TTL_HEIGHT = 12
  private static readonly BTN_HEIGHT = 18
  private static readonly GAP = 1

  private static readonly TITLE = 'Challenges'

  private readonly editable: boolean
  private readonly boxes: CheckBox[] = []

  constructor(checked: number, editable: boolean) {
    super()

    this.editable = editable

    const title = PixelScene.createText(WndChallenges.TITLE, 9)
    title.hardlightColor(Window.TITLE_COLOR)
    title.measure()
    title.x = PixelScene.align(this.windowCamera(), (WndChallenges.WIDTH - title.getWidth()) / 2)
    title.y = PixelScene.align(this.windowCamera(), (WndChallenges.TTL_HEIGHT - title.getHeight()) / 2)
    this.add(title)

    let pos: number = WndChallenges.TTL_HEIGHT
    for (let i = 0; i < Challenges.NAMES.length; i++) {
      const cb = new CheckBox(Challenges.NAMES[i])
      cb.setChecked((checked & Challenges.MASKS[i]) !== 0)
      cb.active = editable

      if (i > 0) {
        pos += WndChallenges.GAP
      }
      cb.setRect(0, pos, WndChallenges.WIDTH, WndChallenges.BTN_HEIGHT)
      pos = cb.bottom()

      this.add(cb)
      this.boxes.push(cb)
    }

    this.resize(WndChallenges.WIDTH, toInt(pos))
  }

  public override onBackPressed(): void {
    // Closing the window is what commits the choice -- there is no OK button.
    if (this.editable) {
      let value = 0
      for (let i = 0; i < this.boxes.length; i++) {
        if (this.boxes[i].checked()) {
          value |= Challenges.MASKS[i]
        }
      }
      PixelDungeon.setChallenges(value)
    }

    super.onBackPressed()
  }
}
