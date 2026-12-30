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
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { bindLate } from '@/pixeldungeon/late'
import { DungeonTilemap } from '@/pixeldungeon/DungeonTilemap'

/** A drop of water tumbling over the lip of a chasm. */
export class FlowParticle extends PixelParticle {
  public static readonly FACTORY: Factory = new (class extends Factory {
    public emit(emitter: Emitter, _index: number, x: number, y: number): void {
      ;(emitter.recycle(FlowParticle) as FlowParticle).resetAt(x, y)
    }
  })()

  constructor() {
    super()

    this.lifespan = 0.6
    this.acc.set(0, 32)
    this.angularSpeed = VisualRandom.FloatRange(-360, +360)
  }

  /** Upstream's `reset( x, y )`; PixelParticle already has a wider one. */
  public resetAt(x: number, y: number): void {
    this.revive()

    this.left = this.lifespan
    this.x = x
    this.y = y

    this.am = 0
    this.size(0)
    this.speed.set(0, 0)
  }

  public override update(): void {
    super.update()

    const p = this.left / this.lifespan
    this.am = (p < 0.5 ? p : 1 - p) * 0.6
    // Swells as it falls, rather than shrinking like most particles.
    this.size((1 - p) * 4)
  }
}

const DELAY = 0.1

/** The waterfall along one cell of a chasm's edge. */
export class Flow extends Group {
  private pos: number
  private fx: number
  private fy: number
  private delay: number

  constructor(pos: number) {
    super()

    this.pos = pos

    const p = DungeonTilemap.tileToWorld(pos)
    this.fx = p.x
    // Poured from the bottom edge of the tile, where the water spills over.
    this.fy = p.y + DungeonTilemap.SIZE - 1

    this.delay = VisualRandom.FloatMax(DELAY)
  }

  public override update(): void {
    this.visible = Dungeon.visible[this.pos]
    if (!this.visible) {
      return
    }

    super.update()

    this.delay -= Game.elapsed
    if (this.delay <= 0) {
      this.delay = VisualRandom.FloatMax(DELAY)
      ;(this.recycle(FlowParticle) as FlowParticle).resetAt(
        this.fx + VisualRandom.FloatMax(DungeonTilemap.SIZE),
        this.fy,
      )
    }
  }
}

bindLate('Flow', Flow)
