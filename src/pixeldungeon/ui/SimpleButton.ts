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

import type { Touch } from '@/watabou/input/Touchscreen'
import { Image } from '@/watabou/noosa/Image'
import { TouchArea } from '@/watabou/noosa/TouchArea'
import { Component } from '@/watabou/noosa/ui/Component'

/** A bare image that brightens under a finger and calls `onClick` when tapped. */
export class SimpleButton extends Component {
  private image!: Image

  constructor(image: Image) {
    super()

    this.image.copy(image)
    this.width = image.width
    this.height = image.height
  }

  protected override createChildren(): void {
    this.image = new Image()
    this.add(this.image)

    const button = this
    const image = this.image
    this.add(
      new (class extends TouchArea {
        protected override onTouchDown(_touch: Touch): void {
          image.brightness(1.2)
        }

        protected override onTouchUp(_touch: Touch): void {
          image.brightness(1.0)
        }

        protected override onClick(_touch: Touch): void {
          button.onClick()
        }
      })(this.image),
    )
  }

  protected override layout(): void {
    this.image.x = this.x
    this.image.y = this.y
  }

  protected onClick(): void {}
}
