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

import type { Image } from '@/watabou/noosa/Image'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { Icons } from './Icons'
import { Tag } from './Tag'

/** The tag that repeats the hero's interrupted action — a walk, say — after something stopped it. */
export class ResumeButton extends Tag {
  private icon!: Image

  constructor() {
    super(0xcdd5c0)

    this.setSize(24, 22)

    this.visible = false
  }

  protected override createChildren(): void {
    super.createChildren()

    this.icon = Icons.get('RESUME')
    this.add(this.icon)
  }

  protected override layout(): void {
    super.layout()

    this.icon.x = PixelScene.align(PixelScene.uiCamera, this.x + 1 + (this.width - this.icon.width) / 2)
    this.icon.y = PixelScene.align(PixelScene.uiCamera, this.y + (this.height - this.icon.height) / 2)
  }

  public override update(): void {
    const prevVisible = this.visible
    this.visible = (Dungeon.hero as Hero).lastAction !== null
    if (this.visible && !prevVisible) {
      this.flash()
    }

    super.update()
  }

  protected override onClick(): void {
    ;(Dungeon.hero as Hero).resume()
  }
}
