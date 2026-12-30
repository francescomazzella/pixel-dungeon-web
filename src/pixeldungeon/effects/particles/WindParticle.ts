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
import { Game } from '@/watabou/noosa/Game'
import { Group } from '@/watabou/noosa/Group'
import { Emitter, Factory } from '@/watabou/noosa/particles/Emitter'
import { PixelParticle } from '@/watabou/noosa/particles/PixelParticle'
import { PointF } from '@/watabou/utils/PointF'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { bindLate } from '@/pixeldungeon/late'
import { DungeonTilemap } from '@/pixeldungeon/DungeonTilemap'

/**
 * Motes drifting over a chasm.
 *
 * The direction is shared and static: every mote on the level blows the same
 * way, and that way wanders a little each time one is released, so the draught
 * shifts as a whole rather than each speck going its own way.
 */
export class WindParticle extends PixelParticle {
  public static readonly FACTORY: Factory = new (class extends Factory {
    public emit(emitter: Emitter, _index: number, x: number, y: number): void {
      ;(emitter.recycle(WindParticle) as WindParticle).resetAt(x, y)
    }
  })()

  private static angle = VisualRandom.FloatMax(PointF.PI2)
  private static wind = new PointF().polar(WindParticle.angle, 5)

  // Upstream's own `size` field, separate from PixelParticle's -- which this
  // port already calls particleSize -- so it takes a third name.
  private windSize = 0

  constructor() {
    super()

    this.lifespan = VisualRandom.FloatRange(1, 2)
    this.windSize = VisualRandom.FloatMax(3)
    this.scale.set(this.windSize, this.windSize)
  }

  /** Upstream's `reset( x, y )`; PixelParticle already has a wider one. */
  public resetAt(x: number, y: number): void {
    this.revive()

    this.left = this.lifespan

    this.speed.setPoint(WindParticle.wind)
    this.speed.scale(this.windSize)

    // Placed half a lifetime upwind, so it drifts through the given point.
    this.x = x - (this.speed.x * this.lifespan) / 2
    this.y = y - (this.speed.y * this.lifespan) / 2

    WindParticle.angle += VisualRandom.FloatRange(-0.1, +0.1)
    WindParticle.wind = new PointF().polar(WindParticle.angle, 5)

    this.am = 0
  }

  public override update(): void {
    super.update()

    // Fades in over the first half of its life and out over the second.
    const p = this.left / this.lifespan
    this.am = (p < 0.5 ? p : 1 - p) * this.windSize * 0.2
  }
}

/** One chasm cell's worth of draught, releasing a mote every few seconds. */
export class Wind extends Group {
  private pos: number
  private wx: number
  private wy: number
  private delay: number

  constructor(pos: number) {
    super()

    this.pos = pos

    const p = DungeonTilemap.tileToWorld(pos)
    this.wx = p.x
    this.wy = p.y

    this.delay = VisualRandom.FloatMax(5)
  }

  public override update(): void {
    this.visible = Dungeon.visible[this.pos]
    if (!this.visible) {
      return
    }

    super.update()

    this.delay -= Game.elapsed
    if (this.delay <= 0) {
      this.delay = VisualRandom.FloatMax(5)
      ;(this.recycle(WindParticle) as WindParticle).resetAt(
        this.wx + VisualRandom.FloatMax(DungeonTilemap.SIZE),
        this.wy + VisualRandom.FloatMax(DungeonTilemap.SIZE),
      )
    }
  }
}

bindLate('Wind', Wind)
