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
import { Shrinking } from '@/watabou/noosa/particles/PixelParticle'
import { ColorMath } from '@/watabou/utils/misc'

/** A tuft of wool, drifting up: the trail of the wand of flock. */
export class WoolParticle extends Shrinking {
  public static readonly FACTORY: Factory = new (class extends Factory {
    public emit(emitter: Emitter, _index: number, x: number, y: number): void {
      ;(emitter.recycle(WoolParticle) as WoolParticle).reset(x, y)
    }
  })()

  constructor() {
    super()

    this.setColor(ColorMath.random(0x999999, 0xeeeee0))
    this.acc.set(0, -40)
  }

  /** Upstream `reset( float, float )`; PixelParticle's own reset takes five arguments. */
  public override reset(x: number, y: number): void {
    this.revive()

    this.x = x
    this.y = y

    this.left = this.lifespan = VisualRandom.FloatRange(0.6, 1)
    this.particleSize = 5

    this.speed.set(VisualRandom.FloatRange(-10, +10), VisualRandom.FloatRange(-10, +10))
  }
}
