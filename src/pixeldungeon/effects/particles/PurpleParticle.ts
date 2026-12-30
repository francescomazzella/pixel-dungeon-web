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
import { ColorMath } from '@/watabou/utils/misc'

/**
 * The disintegration wand's colour: a mote that swells as it fades, cooling
 * from red to violet as it goes.
 *
 * Two factories, as upstream: MISSILE drifts, BURST flies outward and is drawn
 * in light mode.
 */
export class PurpleParticle extends PixelParticle {
  public static readonly MISSILE: Factory = new (class extends Factory {
    public emit(emitter: Emitter, _index: number, x: number, y: number): void {
      ;(emitter.recycle(PurpleParticle) as PurpleParticle).resetAt(x, y)
    }
  })()

  public static readonly BURST: Factory = new (class extends Factory {
    public emit(emitter: Emitter, _index: number, x: number, y: number): void {
      ;(emitter.recycle(PurpleParticle) as PurpleParticle).resetBurst(x, y)
    }

    public override lightMode(): boolean {
      return true
    }
  })()

  constructor() {
    super()
    this.lifespan = 0.5
  }

  /** Upstream's `reset( x, y )`; PixelParticle already has a wider one. */
  public resetAt(x: number, y: number): void {
    this.revive()

    this.x = x
    this.y = y

    this.speed.set(VisualRandom.FloatRange(-5, +5), VisualRandom.FloatRange(-5, +5))

    this.left = this.lifespan
  }

  public resetBurst(x: number, y: number): void {
    this.revive()

    this.x = x
    this.y = y

    this.speed.polar(VisualRandom.FloatMax(PointF.PI2), VisualRandom.FloatRange(16, 32))

    this.left = this.lifespan
  }

  public override update(): void {
    super.update()

    // alpha 1 -> 0 while the mote swells 1 -> 5
    this.am = this.left / this.lifespan
    this.size(5 - this.am * 4)

    // and cools from 0xFF0044 to 0x220066
    this.setColor(ColorMath.interpolate(0x220066, 0xff0044, this.am))
  }
}
