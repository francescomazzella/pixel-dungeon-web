/*
 * Copyright (C) 2012-2015 Oleg Dolya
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

import { RectF } from '@/java/RectF'
import { Texture, type Bitmap } from '@/watabou/gl/Texture'

export class SmartTexture extends Texture {
  public width = 0
  public height = 0

  public fModeMin = 0
  public fModeMax = 0

  public wModeH = 0
  public wModeV = 0

  public bmp: Bitmap | null = null

  constructor(bitmap: Bitmap, filtering: number = Texture.NEAREST, wrapping: number = Texture.CLAMP) {
    super()

    this.bitmap(bitmap)
    this.filter(filtering, filtering)
    this.wrap(wrapping, wrapping)
  }

  public override filter(minMode: number, maxMode: number): void {
    this.fModeMin = minMode
    this.fModeMax = maxMode
    super.filter(minMode, maxMode)
  }

  public override wrap(s: number, t: number): void {
    this.wModeH = s
    this.wModeV = t
    super.wrap(s, t)
  }

  /**
   * Upstream routes through `handMade( bitmap, true )` to work around Android
   * bitmap configs that `GLUtils.texImage2D` mishandles, reordering colour
   * components by hand. `texImage2D` from an ImageBitmap needs no such fixup,
   * so the base implementation is enough here.
   */
  public override bitmap(bitmap: Bitmap): void {
    super.bitmap(bitmap)

    this.bmp = bitmap
    this.width = bitmap.width
    this.height = bitmap.height
  }

  public reload(): void {
    if (this.bmp === null) {
      return
    }
    this.bitmap(this.bmp)
    this.filter(this.fModeMin, this.fModeMax)
    this.wrap(this.wModeH, this.wModeV)
  }

  public override delete(): void {
    super.delete()

    if (this.bmp !== null && 'close' in this.bmp) {
      this.bmp.close()
    }
    this.bmp = null
  }

  public uvRect(left: number, top: number, right: number, bottom: number): RectF {
    return new RectF(left / this.width, top / this.height, right / this.width, bottom / this.height)
  }
}
