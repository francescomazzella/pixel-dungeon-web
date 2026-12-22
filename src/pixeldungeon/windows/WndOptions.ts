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

import { bindLate } from '@/pixeldungeon/late'
import { toInt } from '@/java/lang'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { RedButton } from '@/pixeldungeon/ui/RedButton'
import { Window } from '@/pixeldungeon/ui/Window'

/** A question with a row of buttons; `onSelect` gets the index pressed. */
export class WndOptions extends Window {
  private static readonly WIDTH = 120
  private static readonly MARGIN = 2
  private static readonly BUTTON_HEIGHT = 20

  constructor(title: string, message: string, ...options: string[]) {
    super()

    const tfTitle = PixelScene.createMultiline(title, 9)
    tfTitle.hardlightColor(Window.TITLE_COLOR)
    tfTitle.x = tfTitle.y = WndOptions.MARGIN
    tfTitle.maxWidth = WndOptions.WIDTH - WndOptions.MARGIN * 2
    tfTitle.measure()
    this.add(tfTitle)

    const tfMesage = PixelScene.createMultiline(message, 8)
    tfMesage.maxWidth = WndOptions.WIDTH - WndOptions.MARGIN * 2
    tfMesage.measure()
    tfMesage.x = WndOptions.MARGIN
    tfMesage.y = tfTitle.y + tfTitle.getHeight() + WndOptions.MARGIN
    this.add(tfMesage)

    let pos = tfMesage.y + tfMesage.getHeight() + WndOptions.MARGIN

    const wnd = this
    for (let i = 0; i < options.length; i++) {
      const index = i
      // Upstream's anonymous RedButton, one per option.
      const btn = new (class extends RedButton {
        protected override onClick(): void {
          wnd.hide()
          wnd.onSelect(index)
        }
      })(options[i])
      btn.setRect(WndOptions.MARGIN, pos, WndOptions.WIDTH - WndOptions.MARGIN * 2, WndOptions.BUTTON_HEIGHT)
      this.add(btn)

      pos += WndOptions.BUTTON_HEIGHT + WndOptions.MARGIN
    }

    this.resize(WndOptions.WIDTH, toInt(pos))
  }

  protected onSelect(_index: number): void {}
}

bindLate('WndOptions', WndOptions)
