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

import { idiv } from '@/java/lang'
import type { SmartTexture } from '@/watabou/gltextures/SmartTexture'
import { TextureCache, type TextureSource } from '@/watabou/gltextures/TextureCache'
import { Quad } from '@/watabou/gl/Quad'
import { Rect } from '@/watabou/utils/Rect'
import { NoosaScript } from './NoosaScript'
import type { TextureFilm } from './TextureFilm'
import { Visual } from './Visual'

/**
 * The dungeon floor: one big quad set, rebuilt only for the region marked in
 * `updated`. That partial rebuild is why the level can repaint a few cells per
 * turn without touching the whole map.
 */
export class Tilemap extends Visual {
  protected texture: SmartTexture
  protected tileset: TextureFilm

  protected data: number[] = []
  protected mapWidth = 0
  protected mapHeight = 0
  protected size = 0

  private cellW: number
  private cellH: number

  protected vertices: Float32Array
  protected quads: Float32Array = new Float32Array(0)

  public updated: Rect

  constructor(tx: TextureSource, tileset: TextureFilm) {
    super(0, 0, 0, 0)

    this.texture = TextureCache.get(tx)
    this.tileset = tileset

    const r = tileset.get(0)
    if (r === undefined) {
      throw new Error('Tilemap: tileset has no frame 0')
    }
    this.cellW = tileset.width(r)
    this.cellH = tileset.height(r)

    this.vertices = new Float32Array(16)

    this.updated = new Rect()
  }

  public map(data: number[], cols: number): void {
    this.data = data

    this.mapWidth = cols
    this.mapHeight = idiv(data.length, cols)
    this.size = this.mapWidth * this.mapHeight

    this.width = this.cellW * this.mapWidth
    this.height = this.cellH * this.mapHeight

    this.quads = Quad.createSet(this.size)

    this.updated.set(0, 0, this.mapWidth, this.mapHeight)
  }

  protected updateVertices(): void {
    const { vertices, quads, tileset, data, cellW, cellH, updated, mapWidth } = this

    let y1 = cellH * updated.top
    let y2 = y1 + cellH

    for (let i = updated.top; i < updated.bottom; i++) {
      let x1 = cellW * updated.left
      let x2 = x1 + cellW

      let pos = i * mapWidth + updated.left
      let offset = 16 * pos

      for (let j = updated.left; j < updated.right; j++) {
        const uv = tileset.get(data[pos++])
        if (uv === undefined) {
          throw new Error(`Tilemap: tileset has no frame ${data[pos - 1]}`)
        }

        vertices[0] = x1
        vertices[1] = y1

        vertices[2] = uv.left
        vertices[3] = uv.top

        vertices[4] = x2
        vertices[5] = y1

        vertices[6] = uv.right
        vertices[7] = uv.top

        vertices[8] = x2
        vertices[9] = y2

        vertices[10] = uv.right
        vertices[11] = uv.bottom

        vertices[12] = x1
        vertices[13] = y2

        vertices[14] = uv.left
        vertices[15] = uv.bottom

        quads.set(vertices, offset)
        offset += 16

        x1 = x2
        x2 += cellW
      }

      y1 = y2
      y2 += cellH
    }

    updated.setEmpty()
  }

  public override draw(): void {
    super.draw()

    const script = NoosaScript.get()

    this.texture.bind()

    script.uModel.valueM4(this.matrix)
    script.lighting(this.rm, this.gm, this.bm, this.am, this.ra, this.ga, this.ba, this.aa)

    if (!this.updated.isEmpty()) {
      this.updateVertices()
    }

    // Upstream passes the `camera` field here rather than calling camera(),
    // so a null field falls through to Camera.main inside the script.
    script.setCamera(this.camera)
    script.drawQuadSet(this.quads, this.size)
  }
}
