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

/** Blue dots that gather into a question mark over an identified item. */
export class Identification extends Group {
  private static readonly DOTS = [-1, -3, 0, -3, +1, -3, -1, -2, +1, -2, +1, -1, 0, 0, +1, 0, 0, +1, 0, +3]

  constructor(p: PointF) {
    super()

    const DOTS = Identification.DOTS
    for (let i = 0; i < DOTS.length; i += 2) {
      this.add(new Speck(p.x, p.y, DOTS[i], DOTS[i + 1]))
      this.add(new Speck(p.x, p.y, DOTS[i], DOTS[i + 1]))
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

/** Upstream `Identification.Speck`. */
class Speck extends PixelParticle {
  private static readonly COLOR = 0x4488cc
  private static readonly SIZE = 3

  constructor(x0: number, y0: number, mx: number, my: number) {
    super()

    this.setColor(Speck.COLOR)

    const x1 = x0 + mx * Speck.SIZE
    const y1 = y0 + my * Speck.SIZE

    const p = new PointF().polar(VisualRandom.FloatMax(2 * PointF.PI), 8)
    x0 += p.x
    y0 += p.y

    const dx = x1 - x0
    const dy = y1 - y0

    this.x = x0
    this.y = y0
    this.speed.set(dx, dy)
    this.acc.set(-dx / 4, -dy / 4)

    this.left = this.lifespan = 2
  }

  public override update(): void {
    super.update()

    this.am = 1 - Math.abs(this.left / this.lifespan - 0.5) * 2
    this.am *= this.am
    this.size(this.am * Speck.SIZE)
  }
}
