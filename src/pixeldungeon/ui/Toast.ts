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

import type { BitmapText } from '@/watabou/noosa/BitmapText'
import type { NinePatch } from '@/watabou/noosa/NinePatch'
import { Component } from '@/watabou/noosa/ui/Component'
import { Chrome } from '@/pixeldungeon/Chrome'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { Icons } from './Icons'
import { SimpleButton } from './SimpleButton'

const MARGIN_HOR = 2
const MARGIN_VER = 2

/** A one-line note at the foot of the screen, with a cross to dismiss it. */
export class Toast extends Component {
  protected bg!: NinePatch
  protected close!: SimpleButton
  protected text!: BitmapText

  constructor(text: string) {
    super()
    this.setText(text)

    this.width = this.text.getWidth() + this.close.getWidth() + this.bg.marginHor() + MARGIN_HOR * 3
    this.height =
      Math.max(this.text.getHeight(), this.close.getHeight()) + this.bg.marginVer() + MARGIN_VER * 2
  }

  protected override createChildren(): void {
    super.createChildren()

    this.bg = Chrome.get('TOAST_TR') as NinePatch
    this.add(this.bg)

    const toast = this
    this.close = new (class extends SimpleButton {
      protected override onClick(): void {
        toast.onClose()
      }
    })(Icons.get('CLOSE'))
    this.add(this.close)

    this.text = PixelScene.createText(null, 8)
    this.add(this.text)
  }

  protected override layout(): void {
    super.layout()

    this.bg.x = this.x
    this.bg.y = this.y
    this.bg.size(this.width, this.height)

    this.close.setPos(
      this.bg.x + this.bg.getWidth() - this.bg.marginHor() / 2 - MARGIN_HOR - this.close.getWidth(),
      this.y + (this.height - this.close.getHeight()) / 2,
    )

    this.text.x = this.close.left() - MARGIN_HOR - this.text.getWidth()
    this.text.y = this.y + (this.height - this.text.getHeight()) / 2
    PixelScene.alignVisual(this.text)
  }

  /** Upstream `text( String )`. */
  public setText(txt: string): void {
    this.text.setText(txt)
    this.text.measure()
  }

  protected onClose(): void {}
}
