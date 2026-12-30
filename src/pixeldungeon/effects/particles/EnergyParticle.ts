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
import { Emitter, Factory } from '@/watabou/noosa/particles/Emitter'
import { PixelParticle } from '@/watabou/noosa/particles/PixelParticle'
import { PointF } from '@/watabou/utils/PointF'

/** A mote of pale energy converging on its source: recharging. */
export class EnergyParticle extends PixelParticle {
  public static readonly FACTORY: Factory = new (class extends Factory {
    public emit(emitter: Emitter, _index: number, x: number, y: number): void {
      ;(emitter.recycle(EnergyParticle) as EnergyParticle).reset(x, y)
    }

    public override lightMode(): boolean {
      return true
    }
  })()

  constructor() {
    super()

    this.lifespan = 1
    this.setColor(0xffffaa)

    this.speed.polar(VisualRandom.FloatMax(PointF.PI2), VisualRandom.FloatRange(24, 32))
  }

  /** Upstream `reset( float, float )`; PixelParticle's own reset takes five arguments. */
  public override reset(x: number, y: number): void {
    this.revive()

    this.left = this.lifespan

    this.x = x - this.speed.x * this.lifespan
    this.y = y - this.speed.y * this.lifespan
  }

  public override update(): void {
    super.update()

    const p = this.left / this.lifespan
    this.am = p < 0.5 ? p * p * 4 : (1 - p) * 2
    this.size(VisualRandom.FloatMax((5 * this.left) / this.lifespan))
  }
}
