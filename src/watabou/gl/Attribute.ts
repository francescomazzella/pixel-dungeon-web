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

/** Floats per `Float32Array` element, for converting upstream's float-unit strides to bytes. */
const FLOAT_BYTES = 4

/**
 * The dynamic vertex buffer that stands in for upstream's client-side arrays.
 *
 * Android lets `glVertexAttribPointer` read straight out of a direct
 * `FloatBuffer`; WebGL requires the data to live in a GL buffer object. So the
 * draw calls upload their vertices here first, then point the attributes at
 * offsets within it — which is why `vertexPointer` takes an offset rather than
 * a buffer.
 *
 * No upstream counterpart.
 */
export class VertexBuffer {
  private constructor() {}

  private static buffer: WebGLBuffer | null = null
  private static capacity = 0

  /** Uploads `data` and binds it as the active ARRAY_BUFFER. */
  public static upload(data: Float32Array): void {
    if (VertexBuffer.buffer === null) {
      VertexBuffer.buffer = gl.createBuffer()
      VertexBuffer.capacity = 0
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, VertexBuffer.buffer)

    if (data.byteLength > VertexBuffer.capacity) {
      // Grow in powers of two so streaming sprite batches stop reallocating.
      let capacity = Math.max(VertexBuffer.capacity, 1024)
      while (capacity < data.byteLength) {
        capacity *= 2
      }
      VertexBuffer.capacity = capacity
      gl.bufferData(gl.ARRAY_BUFFER, capacity, gl.STREAM_DRAW)
    }

    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data)
  }

  /** Discards the buffer, e.g. after a context loss. */
  public static reset(): void {
    VertexBuffer.buffer = null
    VertexBuffer.capacity = 0
  }
}

export class Attribute {
  private readonly _location: number

  constructor(location: number) {
    this._location = location
  }

  public location(): number {
    return this._location
  }

  public enable(): void {
    if (this._location >= 0) {
      gl.enableVertexAttribArray(this._location)
    }
  }

  public disable(): void {
    if (this._location >= 0) {
      gl.disableVertexAttribArray(this._location)
    }
  }

  /**
   * `stride` and `offset` are counted in floats, matching the units upstream
   * uses (it passes a stride of 4 for the x/y/u/v layout, and seeks the buffer
   * to float position 0 or 2 rather than passing an offset).
   */
  public vertexPointer(size: number, stride: number, offset: number): void {
    if (this._location < 0) {
      return
    }
    gl.vertexAttribPointer(this._location, size, gl.FLOAT, false, stride * FLOAT_BYTES, offset * FLOAT_BYTES)
  }
}
