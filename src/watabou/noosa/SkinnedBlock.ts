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
import { Texture } from '@/watabou/gl/Texture'
import type { TextureSource } from '@/watabou/gltextures/TextureCache'
import { Image } from './Image'

/**
 * A rectangle filled with a tiled, scrollable texture — the water and the
 * scrolling backdrops.
 *
 * It relies on REPEAT wrapping, which WebGL1 forbids on non-power-of-two
 * textures. WebGL2 allows it, which is part of why this port targets WebGL2.
 */
export class SkinnedBlock extends Image {
  protected scaleX = 1
  protected scaleY = 1

  protected offsetX = 0
  protected offsetY = 0

  public autoAdjust = false

  constructor(width: number, height: number, tx: TextureSource) {
    super(tx)

    this.texture.wrap(Texture.REPEAT, Texture.REPEAT)

    this.size(width, height)
  }

  public override frame(frame: RectF): void {
    this.scaleX = 1
    this.scaleY = 1

    this.offsetX = 0
    this.offsetY = 0

    super.frame(new RectF(0, 0, 1, 1))
  }

  protected override updateFrame(): void {
    if (this.autoAdjust) {
      while (this.offsetX > this.texture.width) {
        this.offsetX -= this.texture.width
      }
      while (this.offsetX < -this.texture.width) {
        this.offsetX += this.texture.width
      }
      while (this.offsetY > this.texture.height) {
        this.offsetY -= this.texture.height
      }
      while (this.offsetY < -this.texture.height) {
        this.offsetY += this.texture.height
      }
    }

    const tw = 1 / this.texture.width
    const th = 1 / this.texture.height

    const u0 = this.offsetX * tw
    const v0 = this.offsetY * th
    const u1 = u0 + (this.width * tw) / this.scaleX
    const v1 = v0 + (this.height * th) / this.scaleY

    const v = this.vertices

    v[2] = u0
    v[3] = v0

    v[6] = u1
    v[7] = v0

    v[10] = u1
    v[11] = v1

    v[14] = u0
    v[15] = v1

    this.dirty = true
  }

  public offsetTo(x: number, y: number): void {
    this.offsetX = x
    this.offsetY = y
    this.updateFrame()
  }

  public offset(x: number, y: number): void {
    this.offsetX += x
    this.offsetY += y
    this.updateFrame()
  }

  public getOffsetX(): number {
    return this.offsetX
  }

  public getOffsetY(): number {
    return this.offsetY
  }

  /** Upstream `scale( float, float )`; renamed away from the `scale` field. */
  public setScale(x: number, y: number): void {
    this.scaleX = x
    this.scaleY = y
    this.updateFrame()
  }

  public size(w: number, h: number): void {
    this.width = w
    this.height = h
    this.updateFrame()
    this.updateVertices()
  }
}
