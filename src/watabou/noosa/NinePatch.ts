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

import type { RectF } from '@/java/RectF'
import type { SmartTexture } from '@/watabou/gltextures/SmartTexture'
import { TextureCache, type TextureSource } from '@/watabou/gltextures/TextureCache'
import { Quad } from '@/watabou/gl/Quad'
import { NoosaScript } from './NoosaScript'
import { Visual } from './Visual'

/**
 * A resizable frame: nine quads whose corners keep their size while the edges
 * and centre stretch. Every window and button chrome in the game is one.
 */
export class NinePatch extends Visual {
  public texture: SmartTexture

  protected vertices: Float32Array
  protected quads: Float32Array

  protected outterF: RectF
  protected innerF: RectF

  protected marginLeft: number
  protected marginRight: number
  protected marginTop: number
  protected marginBottom: number

  protected nWidth: number
  protected nHeight: number

  constructor(
    tx: TextureSource,
    x: number,
    y: number,
    w: number,
    h: number,
    left: number,
    top: number,
    right: number,
    bottom: number,
  ) {
    super(0, 0, 0, 0)

    this.texture = TextureCache.get(tx)
    w = w === 0 ? this.texture.width : w
    h = h === 0 ? this.texture.height : h

    this.nWidth = this.width = w
    this.nHeight = this.height = h

    this.vertices = new Float32Array(16)
    this.quads = Quad.createSet(9)

    this.marginLeft = left
    this.marginRight = right
    this.marginTop = top
    this.marginBottom = bottom

    this.outterF = this.texture.uvRect(x, y, x + w, y + h)
    this.innerF = this.texture.uvRect(x + left, y + top, x + w - right, y + h - bottom)

    this.updateVertices()
  }

  /** Upstream `NinePatch( Object tx, int margin )`. */
  public static uniform(tx: TextureSource, margin: number): NinePatch {
    return new NinePatch(tx, 0, 0, 0, 0, margin, margin, margin, margin)
  }

  /** Upstream `NinePatch( Object tx, int left, int top, int right, int bottom )`. */
  public static margins(
    tx: TextureSource,
    left: number,
    top: number,
    right: number,
    bottom: number,
  ): NinePatch {
    return new NinePatch(tx, 0, 0, 0, 0, left, top, right, bottom)
  }

  /** Upstream `NinePatch( Object tx, int x, int y, int w, int h, int margin )`. */
  public static regionUniform(
    tx: TextureSource,
    x: number,
    y: number,
    w: number,
    h: number,
    margin: number,
  ): NinePatch {
    return new NinePatch(tx, x, y, w, h, margin, margin, margin, margin)
  }

  protected updateVertices(): void {
    const { vertices, quads, outterF: o, innerF: n } = this
    let offset = 0

    const fill = (
      x1: number,
      x2: number,
      y1: number,
      y2: number,
      u1: number,
      u2: number,
      v1: number,
      v2: number,
    ): void => {
      Quad.fill(vertices, x1, x2, y1, y2, u1, u2, v1, v2)
      quads.set(vertices, offset)
      offset += 16
    }

    const right = this.width - this.marginRight
    const bottom = this.height - this.marginBottom
    const { marginLeft: ml, marginTop: mt, width: w, height: h } = this

    fill(0, ml, 0, mt, o.left, n.left, o.top, n.top)
    fill(ml, right, 0, mt, n.left, n.right, o.top, n.top)
    fill(right, w, 0, mt, n.right, o.right, o.top, n.top)

    fill(0, ml, mt, bottom, o.left, n.left, n.top, n.bottom)
    fill(ml, right, mt, bottom, n.left, n.right, n.top, n.bottom)
    fill(right, w, mt, bottom, n.right, o.right, n.top, n.bottom)

    fill(0, ml, bottom, h, o.left, n.left, n.bottom, o.bottom)
    fill(ml, right, bottom, h, n.left, n.right, n.bottom, o.bottom)
    fill(right, w, bottom, h, n.right, o.right, n.bottom, o.bottom)
  }

  public getMarginLeft(): number {
    return this.marginLeft
  }

  public getMarginRight(): number {
    return this.marginRight
  }

  public getMarginTop(): number {
    return this.marginTop
  }

  public getMarginBottom(): number {
    return this.marginBottom
  }

  public marginHor(): number {
    return this.marginLeft + this.marginRight
  }

  public marginVer(): number {
    return this.marginTop + this.marginBottom
  }

  public innerWidth(): number {
    return this.width - this.marginLeft - this.marginRight
  }

  public innerHeight(): number {
    return this.height - this.marginTop - this.marginBottom
  }

  public innerRight(): number {
    return this.width - this.marginRight
  }

  public innerBottom(): number {
    return this.height - this.marginBottom
  }

  public size(width: number, height: number): void {
    this.width = width
    this.height = height
    this.updateVertices()
  }

  public override draw(): void {
    super.draw()

    const script = NoosaScript.get()

    this.texture.bind()

    script.setCamera(this.getCamera())

    script.uModel.valueM4(this.matrix)
    script.lighting(this.rm, this.gm, this.bm, this.am, this.ra, this.ga, this.ba, this.aa)

    script.drawQuadSet(this.quads, 9)
  }
}
