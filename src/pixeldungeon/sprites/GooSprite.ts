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
import { Animation } from '@/watabou/noosa/MovieClip'
import { Emitter, Factory } from '@/watabou/noosa/particles/Emitter'
import { Shrinking } from '@/watabou/noosa/particles/PixelParticle'
import { PointF } from '@/watabou/utils/PointF'
import { MobSprite } from './MobSprite'
import { registerClass } from '@/java/registry'

export class GooSprite extends MobSprite {
  private pumpAnim!: Animation
  private jumpAnim!: Animation

  private spray: Emitter | null = null

  constructor() {
    super()
    this.useLook('sprites.GooSprite')

    this.play(this.idleAnim)
  }

  public pumpUp(): void {
    this.play(this.pumpAnim)
  }

  public override play(anim: Animation | null, force = false): void {
    super.play(anim, force)

    // `pumpAnim` is still unset while the base constructor plays idle.
    if (anim !== null && anim === this.pumpAnim) {
      this.spray = this.centerEmitter()
      this.spray?.pour(GooParticle.FACTORY, 0.04)
    } else if (this.spray !== null && this.spray !== undefined) {
      this.spray.on = false
      this.spray = null
    }
  }

  public override blood(): number {
    return 0xff000000
  }
}

/** Upstream `GooSprite.GooParticle`: the black spray Goo sheds as it pumps up. */
export class GooParticle extends Shrinking {
  public static readonly FACTORY: Factory = new (class extends Factory {
    public emit(emitter: Emitter, _index: number, x: number, y: number): void {
      ;(emitter.recycle(GooParticle) as GooParticle).reset(x, y)
    }
  })()

  constructor() {
    super()

    this.setColor(0x000000)
    this.lifespan = 0.3

    this.acc.set(0, +50)
  }

  /** Upstream `reset( float, float )`; PixelParticle's own reset takes five arguments. */
  public override reset(x: number, y: number): void {
    this.revive()

    this.x = x
    this.y = y

    this.left = this.lifespan

    this.particleSize = 4
    this.speed.polar(-VisualRandom.FloatMax(PointF.PI), VisualRandom.FloatRange(32, 48))
  }

  public override update(): void {
    super.update()
    const p = this.left / this.lifespan
    this.am = p > 0.5 ? (1 - p) * 2 : 1
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.GooSprite', GooSprite)
