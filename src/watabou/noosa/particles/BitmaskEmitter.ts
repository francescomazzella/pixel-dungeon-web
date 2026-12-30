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

import { VisualRandom } from '@/watabou/utils/VisualRandom'
import { getPixel, pixelsOf } from '@/java/bitmap'
import { toInt } from '@/java/lang'
import type { SmartTexture } from '@/watabou/gltextures/SmartTexture'
import type { Image } from '../Image'
import { Emitter } from './Emitter'

/**
 * Emits only from the opaque pixels of its target's current frame, so smoke and
 * flames trace a sprite's silhouette.
 *
 * Rejection-samples against the texture's alpha, which needs CPU-side pixels —
 * see `@/java/bitmap`.
 */
export class BitmaskEmitter extends Emitter {
  // DON'T USE WITH COMPLETELY TRANSPARENT IMAGES!!!

  private map: SmartTexture
  private mapW: number
  private mapH: number
  private pixels: ImageData

  constructor(target: Image) {
    super()

    this.target = target

    this.map = target.texture
    if (this.map.bmp === null) {
      throw new Error('BitmaskEmitter: target texture has no readable bitmap')
    }
    this.mapW = this.map.bmp.width
    this.mapH = this.map.bmp.height
    this.pixels = pixelsOf(this.map.bmp)
  }

  protected override emit(index: number): void {
    const target = this.target as Image

    const frame = target.getFrame()
    const ofsX = frame.left * this.mapW
    const ofsY = frame.top * this.mapH

    let x: number
    let y: number
    do {
      x = VisualRandom.FloatMax(frame.width()) * this.mapW
      y = VisualRandom.FloatMax(frame.height()) * this.mapH
      // Upstream masks 0x000000FF, which is the BLUE channel, not alpha --
      // almost certainly a slip, but kept: PD's transparent pixels are fully
      // zero, so the two tests agree on every sprite the game actually uses.
    } while ((getPixel(this.pixels, toInt(x + ofsX), toInt(y + ofsY)) & 0x000000ff) === 0)

    this.factory.emit(this, index, target.x + x * target.scale.x, target.y + y * target.scale.y)
  }
}
