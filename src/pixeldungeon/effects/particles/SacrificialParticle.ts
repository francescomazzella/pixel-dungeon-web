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

import { Emitter, Factory } from '@/watabou/noosa/particles/Emitter'
import { Shrinking } from '@/watabou/noosa/particles/PixelParticle'

/** A blue flame of the sacrificial fire, rising straight up. */
export class SacrificialParticle extends Shrinking {
  public static readonly FACTORY: Factory = new (class extends Factory {
    public emit(emitter: Emitter, _index: number, x: number, y: number): void {
      ;(emitter.recycle(SacrificialParticle) as SacrificialParticle).reset(x, y)
    }

    public override lightMode(): boolean {
      return true
    }
  })()

  constructor() {
    super()

    this.setColor(0x4488ee)
    this.lifespan = 0.6

    this.acc.set(0, -100)
  }

  /** Upstream `reset( float, float )`; PixelParticle's own reset takes five arguments. */
  public override reset(x: number, y: number): void {
    this.revive()

    this.x = x
    this.y = y - 4

    this.left = this.lifespan

    this.particleSize = 4
    this.speed.setBoth(0)
  }

  public override update(): void {
    super.update()
    const p = this.left / this.lifespan
    this.am = p > 0.75 ? (1 - p) * 4 : 1
  }
}
