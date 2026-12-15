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
import { Badges, type Badge } from '@/pixeldungeon/Badges'
import { BadgeBanner } from '@/pixeldungeon/effects/BadgeBanner'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { Window } from '@/pixeldungeon/ui/Window'
import { Camera } from '@/watabou/noosa/Camera'

/** One badge, blown up to twice size with its description under it. */
export class WndBadge extends Window {
  private static readonly WIDTH = 120
  private static readonly MARGIN = 4

  constructor(badge: Badge) {
    super()

    const icon = BadgeBanner.image(Badges.image(badge))
    icon.scale.set(2, 2)
    this.add(icon)

    const info = PixelScene.createMultiline(Badges.description(badge), 8)
    info.maxWidth = WndBadge.WIDTH - WndBadge.MARGIN * 2
    info.measure()

    const w = Math.max(icon.getWidth(), info.getWidth()) + WndBadge.MARGIN * 2

    icon.x = (w - icon.getWidth()) / 2
    icon.y = WndBadge.MARGIN

    let pos = icon.y + icon.getHeight() + WndBadge.MARGIN
    for (const line of info.split()) {
      line.measure()
      line.x = PixelScene.align(Camera.main, (w - line.getWidth()) / 2)
      line.y = PixelScene.align(Camera.main, pos)
      this.add(line)

      pos += line.getHeight()
    }

    this.resize(toInt(w), toInt(pos + WndBadge.MARGIN))

    BadgeBanner.highlight(icon, Badges.image(badge))
  }
}
