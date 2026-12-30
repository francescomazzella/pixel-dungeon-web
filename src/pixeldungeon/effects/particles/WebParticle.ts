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

/** A strand of web: a long thin streak at a random angle, fading in and out. */
export class WebParticle extends PixelParticle {
  public static readonly FACTORY: Factory = new (class extends Factory {
    public emit(emitter: Emitter, _index: number, x: number, y: number): void {
      // Three strands per emission, so one cell reads as a tangle.
      for (let i = 0; i < 3; i++) {
        ;(emitter.recycle(WebParticle) as WebParticle).resetAt(x, y)
      }
    }
  })()

  constructor() {
    super()

    this.setColor(0xcccccc)
    this.lifespan = 2
  }

  /** Upstream's `reset( x, y )`; PixelParticle already has a wider one. */
  public resetAt(x: number, y: number): void {
    this.revive()

    this.x = x
    this.y = y
    this.left = this.lifespan

    this.angle = VisualRandom.FloatMax(360)
  }

  public override update(): void {
    super.update()

    const p = this.left / this.lifespan
    this.am = p < 0.5 ? p : 1 - p
    // Only the length changes: a strand, not a blob.
    this.scale.y = 16 + p * 8
  }
}
