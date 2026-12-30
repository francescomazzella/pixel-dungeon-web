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
import { Dungeon } from '@/pixeldungeon/Dungeon'

/** A leaf torn off trampled grass. */
export class LeafParticle extends Shrinking {
  /** Upstream also has static color1/color2 fields; nothing reads them. */
  public static readonly GENERAL: Factory = new (class extends Factory {
    public emit(emitter: Emitter, _index: number, x: number, y: number): void {
      const p = emitter.recycle(LeafParticle) as LeafParticle
      p.setColor(ColorMath.random(0x004400, 0x88cc44))
      p.reset(x, y)
    }
  })()

  /** Coloured to match the level it falls on. */
  public static readonly LEVEL_SPECIFIC: Factory = new (class extends Factory {
    public emit(emitter: Emitter, _index: number, x: number, y: number): void {
      const p = emitter.recycle(LeafParticle) as LeafParticle
      p.setColor(ColorMath.random(Dungeon.level.color1, Dungeon.level.color2))
      p.reset(x, y)
    }
  })()

  constructor() {
    super()

    this.lifespan = 1.2
    this.acc.set(0, 25)
  }

  public override reset(x: number, y: number): void {
    this.revive()

    this.x = x
    this.y = y

    this.speed.set(VisualRandom.FloatRange(-8, +8), -20)

    this.left = this.lifespan
    this.particleSize = VisualRandom.FloatRange(2, 3)
  }
}
