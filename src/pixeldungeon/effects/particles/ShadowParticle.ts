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
import { PointF } from '@/watabou/utils/PointF'

/** A wisp of darkness: curses, shadows, a lifted curse rising off an item. */
export class ShadowParticle extends Shrinking {
  public static readonly MISSILE: Factory = new (class extends Factory {
    public emit(emitter: Emitter, _index: number, x: number, y: number): void {
      ;(emitter.recycle(ShadowParticle) as ShadowParticle).reset(x, y)
    }
  })()

  public static readonly CURSE: Factory = new (class extends Factory {
    public emit(emitter: Emitter, _index: number, x: number, y: number): void {
      ;(emitter.recycle(ShadowParticle) as ShadowParticle).resetCurse(x, y)
    }
  })()

  public static readonly UP: Factory = new (class extends Factory {
    public emit(emitter: Emitter, _index: number, x: number, y: number): void {
      ;(emitter.recycle(ShadowParticle) as ShadowParticle).resetUp(x, y)
    }
  })()

  /** Upstream `reset( float, float )`; PixelParticle's own reset takes five arguments. */
  public override reset(x: number, y: number): void {
    this.revive()

    this.x = x
    this.y = y

    this.speed.set(VisualRandom.FloatRange(-5, +5), VisualRandom.FloatRange(-5, +5))

    this.particleSize = 6
    this.left = this.lifespan = 0.5
  }

  public resetCurse(x: number, y: number): void {
    this.revive()

    this.particleSize = 8
    this.left = this.lifespan = 0.5

    this.speed.polar(VisualRandom.FloatMax(PointF.PI2), VisualRandom.FloatRange(16, 32))
    this.x = x - this.speed.x * this.lifespan
    this.y = y - this.speed.y * this.lifespan
  }

  public resetUp(x: number, y: number): void {
    this.revive()

    this.speed.set(VisualRandom.FloatRange(-8, +8), VisualRandom.FloatRange(-32, -48))
    this.x = x
    this.y = y

    this.particleSize = 6
    this.left = this.lifespan = 1
  }

  public override update(): void {
    super.update()

    const p = this.left / this.lifespan
    // alpha: 0 -> 1 -> 0; size: 6 -> 0; color: 0x660044 -> 0x000000
    this.setColor(ColorMath.interpolate(0x000000, 0x440044, p))
    this.am = p < 0.5 ? p * p * 4 : (1 - p) * 2
  }
}
