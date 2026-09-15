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

import { Game } from '@/watabou/noosa/Game'
import type { NinePatch } from '@/watabou/noosa/NinePatch'
import { Button } from '@/watabou/noosa/ui/Button'
import { Chrome } from '@/pixeldungeon/Chrome'

/** A coloured tab hanging off the right edge of the screen, which flashes when it changes. */
export class Tag extends Button {
  private r: number
  private g: number
  private b: number
  protected bg!: NinePatch

  protected lightness = 0

  constructor(color: number) {
    super()

    this.r = (color >> 16) / 255
    this.g = ((color >> 8) & 0xff) / 255
    this.b = (color & 0xff) / 255
  }

  protected override createChildren(): void {
    super.createChildren()

    this.bg = Chrome.get('TAG') as NinePatch
    this.add(this.bg)
  }

  protected override layout(): void {
    super.layout()

    this.bg.x = this.x
    this.bg.y = this.y
    this.bg.size(this.width, this.height)
  }

  public flash(): void {
    this.lightness = 1
  }

  public override update(): void {
    super.update()

    if (this.visible && this.lightness > 0.5) {
      if ((this.lightness -= Game.elapsed) > 0.5) {
        this.bg.ra = this.bg.ga = this.bg.ba = 2 * this.lightness - 1
        this.bg.rm = 2 * this.r * (1 - this.lightness)
        this.bg.gm = 2 * this.g * (1 - this.lightness)
        this.bg.bm = 2 * this.b * (1 - this.lightness)
      } else {
        this.bg.hardlight(this.r, this.g, this.b)
      }
    }
  }
}
