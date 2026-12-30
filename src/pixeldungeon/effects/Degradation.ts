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

import { VisualRandom } from '@/watabou/utils/VisualRandom'
import { gl } from '@/watabou/gl/context'
import { Group } from '@/watabou/noosa/Group'
import { PixelParticle } from '@/watabou/noosa/particles/PixelParticle'
import { PointF } from '@/watabou/utils/PointF'

/**
 * The burst of red specks when an item breaks, arranged into a crude picture
 * of what broke -- a sword, a breastplate, a ring, a wand.
 *
 * Each pair in the matrix is one cell of a 3px grid, and two specks are thrown
 * at it from a random direction so the shape assembles itself out of the air.
 */
const WEAPON = [+2, -2, +1, -1, 0, 0, -1, +1, -2, +2, -2, 0, 0, +2]

// prettier-ignore
const ARMOR = [
  -2, -1, -1, -1, +1, -1, +2, -1,
  -2,  0, -1,  0,  0,  0, +1,  0, +2, 0,
  -1, +1, +1, +1,
  -1, +2,  0, +2, +1, +2,
]

// prettier-ignore
const RING = [
   0, -1,
  -1,  0,  0,  0, +1, 0,
  -1, +1, +1, +1,
  -1, +2,  0, +2, +1, +2,
]

const WAND = [+2, -2, +1, -1, 0, 0, -1, +1, -2, +2, +1, -2, +2, -1]

const COLOR = 0xff4422
const SIZE = 3

export class Degradation extends Group {
  public static weapon(p: PointF): Degradation {
    return new Degradation(p, WEAPON)
  }

  public static armor(p: PointF): Degradation {
    return new Degradation(p, ARMOR)
  }

  public static ring(p: PointF): Degradation {
    return new Degradation(p, RING)
  }

  public static wand(p: PointF): Degradation {
    return new Degradation(p, WAND)
  }

  private constructor(p: PointF, matrix: number[]) {
    super()

    for (let i = 0; i < matrix.length; i += 2) {
      this.add(new Speck(p.x, p.y, matrix[i], matrix[i + 1]))
      this.add(new Speck(p.x, p.y, matrix[i], matrix[i + 1]))
    }
  }

  public override update(): void {
    super.update()

    if (this.countLiving() === 0) {
      this.killAndErase()
    }
  }

  public override draw(): void {
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE)
    super.draw()
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
  }
}

/** One speck, flung outward and decelerating onto its place in the shape. */
export class Speck extends PixelParticle {
  constructor(x0: number, y0: number, mx: number, my: number) {
    super()

    this.setColor(COLOR)

    const x1 = x0 + mx * SIZE
    const y1 = y0 + my * SIZE

    // Thrown from a random point on a small circle, so the shape forms out of
    // a scatter rather than from the centre.
    const p = new PointF().polar(VisualRandom.FloatMax(2 * PointF.PI), 8)
    const sx = x0 + p.x
    const sy = y0 + p.y

    const dx = x1 - sx
    const dy = y1 - sy

    this.x = sx
    this.y = sy
    this.speed.set(dx, dy)
    this.acc.set(-dx / 4, -dy / 4)

    this.left = this.lifespan = 2
  }

  public override update(): void {
    super.update()

    // Brightest at the halfway point, squared so the fade is sharper.
    this.am = 1 - Math.abs(this.left / this.lifespan - 0.5) * 2
    this.am *= this.am
    this.size(this.am * SIZE)
  }
}
