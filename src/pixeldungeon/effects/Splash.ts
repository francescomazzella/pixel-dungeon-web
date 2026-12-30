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
import type { PointF } from '@/watabou/utils/PointF'
import { bindLate, late } from '@/pixeldungeon/late'

/**
 * A burst of coloured droplets: blood from a wound, or whatever a potion was
 * made of.
 *
 * The factory is a single shared instance whose colour and spread are set just
 * before each burst, exactly as upstream does -- the emitter reads them
 * synchronously, so there is no window for two bursts to cross.
 */
class SplashFactory extends Factory {
  public color = 0
  public dir = 0
  public cone = 0

  public emit(emitter: Emitter, _index: number, x: number, y: number): void {
    const p = emitter.recycle(Shrinking) as Shrinking
    p.reset(x, y, this.color, 4, VisualRandom.FloatRange(0.5, 1.0))
    p.speed.polar(
      VisualRandom.FloatRange(this.dir - this.cone / 2, this.dir + this.cone / 2),
      VisualRandom.FloatRange(40, 80),
    )
    p.acc.set(0, +100)
  }
}

const FACTORY = new SplashFactory()

export class Splash {
  private constructor() {}

  /** Upstream `at( int cell, int color, int n )`. */
  public static atCell(cell: number, color: number, n: number): void {
    Splash.at(late.DungeonTilemap.tileCenterToWorld(cell), color, n)
  }

  /** Upstream `at( PointF p, int color, int n )` -- straight up, half a circle. */
  public static at(p: PointF, color: number, n: number): void {
    Splash.atCone(p, -Math.PI / 2, Math.PI, color, n)
  }

  /** Upstream `at( PointF p, float dir, float cone, int color, int n )`. */
  public static atCone(p: PointF, dir: number, cone: number, color: number, n: number): void {
    if (n <= 0) {
      return
    }

    // GameScene and DungeonTilemap both come through `late`: CharSprite
    // imports this module directly, and both of those reach CharSprite back.
    const emitter = late.GameScene.emitter()
    if (emitter === null) {
      return
    }

    emitter.posPoint(p)

    FACTORY.color = color
    FACTORY.dir = dir
    FACTORY.cone = cone

    emitter.burst(FACTORY, n)
  }
}

// Heap reaches Splash through `late`; see late.ts.
bindLate('Splash', Splash)
