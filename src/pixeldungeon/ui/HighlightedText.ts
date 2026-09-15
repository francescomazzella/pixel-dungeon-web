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

import type { BitmapTextMultiline } from '@/watabou/noosa/BitmapTextMultiline'
import { Component } from '@/watabou/noosa/ui/Component'
import { Highlighter } from '@/watabou/utils/Highlighter'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'

/**
 * Multiline text where `_underscored_` spans are drawn in a second colour: two
 * copies of the same text, each masked to its own characters.
 */
export class HighlightedText extends Component {
  protected normal!: BitmapTextMultiline
  protected highlighted!: BitmapTextMultiline

  protected nColor = 0xffffff
  protected hColor = 0xffff44

  constructor(size: number) {
    super()

    this.normal = PixelScene.createMultiline(null, size)
    this.add(this.normal)

    this.highlighted = PixelScene.createMultiline(null, size)
    this.add(this.highlighted)

    this.setColor(0xffffff, 0xffff44)
  }

  protected override layout(): void {
    this.normal.x = this.highlighted.x = this.x
    this.normal.y = this.highlighted.y = this.y
  }

  public text(value: string, maxWidth: number): void {
    const hl = new Highlighter(value)

    this.normal.setText(hl.text)
    this.normal.maxWidth = maxWidth
    this.normal.measure()

    if (hl.isHighlighted()) {
      this.normal.mask = hl.inverted()

      this.highlighted.setText(hl.text)
      this.highlighted.maxWidth = maxWidth
      this.highlighted.measure()

      this.highlighted.mask = hl.mask
      this.highlighted.visible = true
    } else {
      this.highlighted.visible = false
    }

    this.width = this.normal.getWidth()
    this.height = this.normal.getHeight()
  }

  public setColor(n: number, h: number): void {
    this.normal.hardlightColor(n)
    this.highlighted.hardlightColor(h)
  }
}
