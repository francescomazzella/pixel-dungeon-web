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

/** Column-major 4x4 matrices, held as 16-element Float32Arrays. */
export class Matrix {
  private constructor() {}

  public static readonly G2RAD = 0.01745329251994329576923690768489

  public static clone(m: Float32Array): Float32Array {
    return m.slice()
  }

  public static copy(src: Float32Array, dst: Float32Array): void {
    dst.set(src)
  }

  public static setIdentity(m: Float32Array): void {
    m.fill(0)
    for (let i = 0; i < 16; i += 5) {
      m[i] = 1
    }
  }

  public static rotate(m: Float32Array, a: number): void {
    a *= Matrix.G2RAD
    const sin = Math.sin(a)
    const cos = Math.cos(a)
    const m0 = m[0]
    const m1 = m[1]
    const m4 = m[4]
    const m5 = m[5]
    m[0] = m0 * cos + m4 * sin
    m[1] = m1 * cos + m5 * sin
    m[4] = -m0 * sin + m4 * cos
    m[5] = -m1 * sin + m5 * cos
  }

  public static skewX(m: Float32Array, a: number): void {
    const t = Math.tan(a * Matrix.G2RAD)
    m[4] += -m[0] * t
    m[5] += -m[1] * t
  }

  public static skewY(m: Float32Array, a: number): void {
    const t = Math.tan(a * Matrix.G2RAD)
    m[0] += m[4] * t
    m[1] += m[5] * t
  }

  public static scale(m: Float32Array, x: number, y: number): void {
    m[0] *= x
    m[1] *= x
    m[2] *= x
    m[3] *= x
    m[4] *= y
    m[5] *= y
    m[6] *= y
    m[7] *= y
  }

  public static translate(m: Float32Array, x: number, y: number): void {
    m[12] += m[0] * x + m[4] * y
    m[13] += m[1] * x + m[5] * y
  }

  /**
   * `result = left * right`.
   *
   * Upstream delegates to `android.opengl.Matrix.multiplyMM`; this is that
   * routine written out. `result` must not alias either input.
   */
  public static multiply(left: Float32Array, right: Float32Array, result: Float32Array): void {
    for (let i = 0; i < 4; i++) {
      const i4 = i * 4
      const r0 = right[i4]
      const r1 = right[i4 + 1]
      const r2 = right[i4 + 2]
      const r3 = right[i4 + 3]

      result[i4] = left[0] * r0 + left[4] * r1 + left[8] * r2 + left[12] * r3
      result[i4 + 1] = left[1] * r0 + left[5] * r1 + left[9] * r2 + left[13] * r3
      result[i4 + 2] = left[2] * r0 + left[6] * r1 + left[10] * r2 + left[14] * r3
      result[i4 + 3] = left[3] * r0 + left[7] * r1 + left[11] * r2 + left[15] * r3
    }
  }
}
