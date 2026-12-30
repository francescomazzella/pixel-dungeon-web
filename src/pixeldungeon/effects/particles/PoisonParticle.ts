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
import { ColorMath } from '@/watabou/utils/misc'

/** A drop of poison, swelling and fading from purple to green. */
export class PoisonParticle extends PixelParticle {
  public static readonly MISSILE: Factory = new (class extends Factory {
    public emit(emitter: Emitter, _index: number, x: number, y: number): void {
      ;(emitter.recycle(PoisonParticle) as PoisonParticle).resetMissile(x, y)
    }

    public override lightMode(): boolean {
      return true
    }
  })()

  public static readonly SPLASH: Factory = new (class extends Factory {
    public emit(emitter: Emitter, _index: number, x: number, y: number): void {
      ;(emitter.recycle(PoisonParticle) as PoisonParticle).resetSplash(x, y)
    }

    public override lightMode(): boolean {
      return true
    }
  })()

  constructor() {
    super()

    this.lifespan = 0.6

    this.acc.set(0, +30)
  }

  public resetMissile(x: number, y: number): void {
    this.revive()

    this.x = x
    this.y = y

    this.left = this.lifespan

    this.speed.polar(-VisualRandom.FloatMax(3.1415926), VisualRandom.FloatMax(6))
  }

  public resetSplash(x: number, y: number): void {
    this.revive()

    this.x = x
    this.y = y

    this.left = this.lifespan

    this.speed.polar(VisualRandom.FloatMax(3.1415926), VisualRandom.FloatRange(10, 20))
  }

  public override update(): void {
    super.update()
    // alpha: 1 -> 0; size: 1 -> 4
    this.size(4 - (this.am = this.left / this.lifespan) * 3)
    // color: 0x8844ff -> 0x00ff00
    this.setColor(ColorMath.interpolate(0x00ff00, 0x8844ff, this.am))
  }
}
