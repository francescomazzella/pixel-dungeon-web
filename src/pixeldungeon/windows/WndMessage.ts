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
import { PixelDungeon } from '@/pixeldungeon/PixelDungeon'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { Window } from '@/pixeldungeon/ui/Window'

/** A plain text message in a window. */
export class WndMessage extends Window {
  private static readonly WIDTH_P = 120
  private static readonly WIDTH_L = 144

  private static readonly MARGIN = 4

  constructor(text: string) {
    super()

    const info = PixelScene.createMultiline(text, 6)
    info.maxWidth =
      (PixelDungeon.landscape() ? WndMessage.WIDTH_L : WndMessage.WIDTH_P) - WndMessage.MARGIN * 2
    info.measure()
    info.x = info.y = WndMessage.MARGIN
    this.add(info)

    this.resize(
      toInt(info.getWidth()) + WndMessage.MARGIN * 2,
      toInt(info.getHeight()) + WndMessage.MARGIN * 2,
    )
  }
}

bindLate('WndMessage', WndMessage)
