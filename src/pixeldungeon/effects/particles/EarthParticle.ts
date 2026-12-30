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

/**
 * A clod of earth thrown up from the floor.
 *
 * Distinct from `MagicMissile.EarthParticle`, which upstream keeps as an inner
 * class of the missile and which this port already has; both exist upstream.
 */
export class EarthParticle extends PixelParticle {
  public static readonly FACTORY: Factory = new (class extends Factory {
    public emit(emitter: Emitter, _index: number, x: number, y: number): void {
      ;(emitter.recycle(EarthParticle) as EarthParticle).resetAt(x, y)
    }
  })()

  constructor() {
    super()

    this.setColor(ColorMath.random(0x444444, 0x777766))
    this.angle = VisualRandom.FloatRange(-30, 30)
    this.lifespan = 0.5
  }

  /** Upstream's `reset( x, y )`; PixelParticle already has a wider one. */
  public resetAt(x: number, y: number): void {
    this.revive()

    this.x = x
    this.y = y
    this.left = this.lifespan
  }

  public override update(): void {
    super.update()

    // Swells to full size halfway through, then shrinks away.
    const p = this.left / this.lifespan
    this.size((p < 0.5 ? p : 1 - p) * 16)
  }
}
