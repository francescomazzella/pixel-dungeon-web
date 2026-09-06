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

import { gl } from './context'

/**
 * Quad geometry. Each vertex is four floats — x, y, u, v — so one quad is
 * sixteen floats and a set of `n` quads is `n * 16`.
 *
 * Upstream allocates direct `FloatBuffer`s and hands their pointers straight to
 * `glVertexAttribPointer`. WebGL has no client-side arrays, so vertices here are
 * plain `Float32Array`s that `Attribute.vertexPointer` uploads into a buffer,
 * and the shared index data lives in a real GL element buffer.
 */
export class Quad {
  private constructor() {}

  // 0---1
  // | \ |
  // 3---2
  public static readonly VALUES: readonly number[] = [0, 1, 2, 0, 2, 3]

  public static readonly SIZE = Quad.VALUES.length

  private static indices: WebGLBuffer | null = null
  private static indexSize = 0

  public static create(): Float32Array {
    return new Float32Array(16)
  }

  public static createSet(size: number): Float32Array {
    return new Float32Array(size * 16)
  }

  /** The shared element buffer, grown to hold at least `size` quads. */
  public static getIndices(size: number): WebGLBuffer {
    if (size > Quad.indexSize) {
      Quad.indexSize = size

      const values = new Uint16Array(size * 6)
      let pos = 0
      const limit = size * 4
      for (let ofs = 0; ofs < limit; ofs += 4) {
        values[pos++] = ofs + 0
        values[pos++] = ofs + 1
        values[pos++] = ofs + 2
        values[pos++] = ofs + 0
        values[pos++] = ofs + 2
        values[pos++] = ofs + 3
      }

      if (Quad.indices === null) {
        Quad.indices = gl.createBuffer()
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, Quad.indices)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, values, gl.STATIC_DRAW)
    }

    return Quad.indices as WebGLBuffer
  }

  /** Discards the cached element buffer, e.g. after a context loss. */
  public static reset(): void {
    Quad.indices = null
    Quad.indexSize = 0
  }

  public static fill(
    v: Float32Array,
    x1: number,
    x2: number,
    y1: number,
    y2: number,
    u1: number,
    u2: number,
    v1: number,
    v2: number,
  ): void {
    v[0] = x1
    v[1] = y1
    v[2] = u1
    v[3] = v1

    v[4] = x2
    v[5] = y1
    v[6] = u2
    v[7] = v1

    v[8] = x2
    v[9] = y2
    v[10] = u2
    v[11] = v2

    v[12] = x1
    v[13] = y2
    v[14] = u1
    v[15] = v2
  }

  public static fillXY(v: Float32Array, x1: number, x2: number, y1: number, y2: number): void {
    v[0] = x1
    v[1] = y1

    v[4] = x2
    v[5] = y1

    v[8] = x2
    v[9] = y2

    v[12] = x1
    v[13] = y2
  }

  public static fillUV(v: Float32Array, u1: number, u2: number, v1: number, v2: number): void {
    v[2] = u1
    v[3] = v1

    v[6] = u2
    v[7] = v1

    v[10] = u2
    v[11] = v2

    v[14] = u1
    v[15] = v2
  }
}
