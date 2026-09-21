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

import { gl } from '@/watabou/gl/context'
import { Gradient } from '@/watabou/gltextures/Gradient'
import type { SmartTexture } from '@/watabou/gltextures/SmartTexture'
import { Game } from '@/watabou/noosa/Game'
import type { Group } from '@/watabou/noosa/Group'
import { NoosaScript } from '@/watabou/noosa/NoosaScript'
import { Visual } from '@/watabou/noosa/Visual'
import type { PointF } from '@/watabou/utils/PointF'

/**
 * A star of light rays that swells and fades — cast over a reader, a
 * resurrection, a level feeling.
 *
 * Upstream fills direct buffers once and hands them to GL each draw. Here the
 * vertices are a Float32Array (NoosaScript uploads it), and the indices go
 * into an element buffer made on first draw, so building a Flare needs no GL.
 */
export class Flare extends Visual {
  private duration = 0
  private lifespan = 0

  private lightMode = true

  private texture: SmartTexture

  private vertices: Float32Array
  private indexValues: Uint16Array
  private indices: WebGLBuffer | null = null

  private nRays: number

  constructor(nRays: number, radius: number) {
    super(0, 0, 0, 0)

    const gradient = [0xffffffff, 0x00ffffff]
    this.texture = new Gradient(gradient)

    this.nRays = nRays

    this.angle = 45
    this.angularSpeed = 180

    this.vertices = new Float32Array((nRays * 2 + 1) * 4)
    this.indexValues = new Uint16Array(nRays * 3)

    let v = 0
    let n = 0

    this.vertices.set([0, 0, 0.25, 0], v)
    v += 4

    for (let i = 0; i < nRays; i++) {
      let a = (i * 3.1415926 * 2) / nRays
      this.vertices.set([Math.cos(a) * radius, Math.sin(a) * radius, 0.75, 0], v)
      v += 4

      a += (3.1415926 * 2) / nRays / 2
      this.vertices.set([Math.cos(a) * radius, Math.sin(a) * radius, 0.75, 0], v)
      v += 4

      this.indexValues[n++] = 0
      this.indexValues[n++] = 1 + i * 2
      this.indexValues[n++] = 2 + i * 2
    }
  }

  /** Upstream `color( int, boolean )`, renamed: Visual already has `color( r, g, b )`. */
  public flareColor(color: number, lightMode: boolean): Flare {
    this.lightMode = lightMode
    this.hardlightColor(color)

    return this
  }

  /** Upstream `show( Visual, float )`: behind the visual, at its centre. */
  public show(visual: Visual, duration: number): Flare {
    this.setPoint(visual.center())
    visual.parent?.addToBack(this)

    this.lifespan = this.duration = duration

    return this
  }

  /** Upstream `show( Group, PointF, float )`. */
  public showAt(parent: Group, pos: PointF, duration: number): Flare {
    this.setPoint(pos)
    parent.add(this)

    this.lifespan = this.duration = duration

    return this
  }

  public override update(): void {
    super.update()

    if (this.duration > 0) {
      if ((this.lifespan -= Game.elapsed) > 0) {
        // 0 -> 1
        let p = 1 - this.lifespan / this.duration
        p = p < 0.25 ? p * 4 : (1 - p) * 1.333
        this.scale.setBoth(p)
        this.setAlpha(p)
      } else {
        this.killAndErase()
      }
    }
  }

  public override draw(): void {
    super.draw()

    if (this.lightMode) {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE)
      this.drawRays()
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
    } else {
      this.drawRays()
    }
  }

  private drawRays(): void {
    if (this.indices === null) {
      this.indices = gl.createBuffer()
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indices)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.indexValues, gl.STATIC_DRAW)
    }

    const script = NoosaScript.get()

    this.texture.bind()

    script.uModel.valueM4(this.matrix)
    script.lighting(this.rm, this.gm, this.bm, this.am, this.ra, this.ga, this.ba, this.aa)

    script.setCamera(this.camera)
    script.drawElements(this.vertices, this.indices as WebGLBuffer, this.nRays * 3)
  }

  public override destroy(): void {
    super.destroy()
    if (this.indices !== null) {
      gl.deleteBuffer(this.indices)
      this.indices = null
    }
  }
}
