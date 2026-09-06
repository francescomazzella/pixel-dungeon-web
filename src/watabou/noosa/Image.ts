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
import type { SmartTexture } from '@/watabou/gltextures/SmartTexture'
import { TextureCache, type TextureSource } from '@/watabou/gltextures/TextureCache'
import { Quad } from '@/watabou/gl/Quad'
import { NoosaScript } from './NoosaScript'
import { Visual } from './Visual'

/** A single textured quad — the base of every sprite in the game. */
export class Image extends Visual {
  public texture: SmartTexture = null as unknown as SmartTexture
  protected frameRect: RectF = new RectF(0, 0, 1, 1)

  public flipHorizontal = false
  public flipVertical = false

  protected vertices: Float32Array

  protected dirty = false

  constructor(tx?: TextureSource) {
    super(0, 0, 0, 0)

    this.vertices = Quad.create()

    if (tx !== undefined) {
      this.setTexture(tx)
    }
  }

  /** Upstream `Image( Image src )`. */
  public static fromImage(src: Image): Image {
    const image = new Image()
    image.copy(src)
    return image
  }

  /** Upstream `Image( Object tx, int left, int top, int width, int height )`. */
  public static fromRegion(
    tx: TextureSource,
    left: number,
    top: number,
    width: number,
    height: number,
  ): Image {
    const image = new Image(tx)
    image.frame(image.texture.uvRect(left, top, left + width, top + height))
    return image
  }

  /** Upstream `texture( Object tx )`. */
  public setTexture(tx: TextureSource): void {
    this.texture = TextureCache.get(tx)
    this.frame(new RectF(0, 0, 1, 1))
  }

  public frame(frame: RectF): void {
    this.frameRect = frame

    this.width = frame.width() * this.texture.width
    this.height = frame.height() * this.texture.height

    this.updateFrame()
    this.updateVertices()
  }

  /** Upstream `frame( int left, int top, int width, int height )`. */
  public frameRegion(left: number, top: number, width: number, height: number): void {
    this.frame(this.texture.uvRect(left, top, left + width, top + height))
  }

  /** Upstream `frame()`. */
  public getFrame(): RectF {
    return RectF.from(this.frameRect)
  }

  public copy(other: Image): void {
    this.texture = other.texture
    this.frameRect = RectF.from(other.frameRect)

    this.width = other.width
    this.height = other.height

    this.updateFrame()
    this.updateVertices()
  }

  protected updateFrame(): void {
    const v = this.vertices
    const frame = this.frameRect

    if (this.flipHorizontal) {
      v[2] = frame.right
      v[6] = frame.left
      v[10] = frame.left
      v[14] = frame.right
    } else {
      v[2] = frame.left
      v[6] = frame.right
      v[10] = frame.right
      v[14] = frame.left
    }

    if (this.flipVertical) {
      v[3] = frame.bottom
      v[7] = frame.bottom
      v[11] = frame.top
      v[15] = frame.top
    } else {
      v[3] = frame.top
      v[7] = frame.top
      v[11] = frame.bottom
      v[15] = frame.bottom
    }

    this.dirty = true
  }

  protected updateVertices(): void {
    const v = this.vertices

    v[0] = 0
    v[1] = 0

    v[4] = this.width
    v[5] = 0

    v[8] = this.width
    v[9] = this.height

    v[12] = 0
    v[13] = this.height

    this.dirty = true
  }

  public override draw(): void {
    super.draw()

    const script = NoosaScript.get()

    this.texture.bind()

    script.setCamera(this.getCamera())

    script.uModel.valueM4(this.matrix)
    script.lighting(this.rm, this.gm, this.bm, this.am, this.ra, this.ga, this.ba, this.aa)

    // Upstream copies into a FloatBuffer here; this port's vertices already live
    // in the Float32Array that drawQuad uploads, so `dirty` only gates the copy
    // upstream needed.
    this.dirty = false
    script.drawQuad(this.vertices)
  }
}
