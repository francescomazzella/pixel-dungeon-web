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

/** A rising shaft of light — the dew vial's glow when it fills. */
export class ShaftParticle extends PixelParticle {
  public static readonly FACTORY: Factory = new (class extends Factory {
    public emit(emitter: Emitter, _index: number, x: number, y: number): void {
      ;(emitter.recycle(ShaftParticle) as ShaftParticle).reset(x, y)
    }

    public override lightMode(): boolean {
      return true
    }
  })()

  private offs = 0

  constructor() {
    super()

    this.lifespan = 1.2
    this.speed.set(0, -6)
  }

  public override reset(x: number, y: number): void {
    this.revive()

    this.x = x
    this.y = y

    this.offs = -VisualRandom.FloatMax(this.lifespan)
    this.left = this.lifespan - this.offs
  }

  public override update(): void {
    super.update()

    const p = this.left / this.lifespan
    this.am = p < 0.5 ? p : 1 - p
    this.scale.x = (1 - p) * 4
    this.scale.y = 16 + (1 - p) * 16
  }
}
