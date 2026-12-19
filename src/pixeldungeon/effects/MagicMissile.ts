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

import { Game } from '@/watabou/noosa/Game'
import type { Group } from '@/watabou/noosa/Group'
import { Emitter, Factory } from '@/watabou/noosa/particles/Emitter'
import { PurpleParticle } from '@/pixeldungeon/effects/particles/PurpleParticle'
import { PixelParticle, Shrinking } from '@/watabou/noosa/particles/PixelParticle'
import { PointF } from '@/watabou/utils/PointF'
import { Random } from '@/watabou/utils/Random'
import { ColorMath, type Callback } from '@/watabou/utils/misc'
import { DungeonTilemap } from '@/pixeldungeon/DungeonTilemap'
import { FlameParticle } from '@/pixeldungeon/effects/particles/FlameParticle'
import { LeafParticle } from '@/pixeldungeon/effects/particles/LeafParticle'
import { PoisonParticle } from '@/pixeldungeon/effects/particles/PoisonParticle'
import { ShadowParticle } from '@/pixeldungeon/effects/particles/ShadowParticle'
import { skipped } from '@/java/notPorted'

/**
 * A bolt of magic travelling from one cell to another, trailing particles and
 * calling back when it lands. Every wand's `fx` is one of the statics below.
 *
 * Not ported: `wool`, whose WoolParticle belongs to the wand of flock, which
 * is not ported either. It falls back to `blueLight` so a caller still gets
 * its callback.
 */
export class MagicMissile extends Emitter {
  private static readonly SPEED = 200

  private callback: Callback | null = null

  private sx = 0
  private sy = 0
  // Upstream names this `time`, shadowing Emitter's own `time` field -- Java
  // gives the subclass a second, separate field. TypeScript has no field
  // shadowing, and sharing one would make the bolt's flight fight the
  // emitter's pour interval, so this one is renamed.
  private flightTime = 0

  public reset(from: number, to: number, callback: Callback | null): void
  public reset(from: number, to: number, velocity: number, callback: Callback | null): void
  public reset(
    from: number,
    to: number,
    velocityOrCallback: number | Callback | null,
    maybeCallback?: Callback | null,
  ): void {
    const velocity = typeof velocityOrCallback === 'number' ? velocityOrCallback : MagicMissile.SPEED
    const callback = typeof velocityOrCallback === 'number' ? (maybeCallback ?? null) : velocityOrCallback

    this.callback = callback

    this.revive()

    const pf = DungeonTilemap.tileCenterToWorld(from)
    const pt = DungeonTilemap.tileCenterToWorld(to)

    this.x = pf.x
    this.y = pf.y
    this.width = 0
    this.height = 0

    const d = PointF.diff(pt, pf)
    const speed = new PointF(d.x, d.y).normalize().scale(velocity)
    this.sx = speed.x
    this.sy = speed.y
    this.flightTime = d.length() / velocity
  }

  /** Upstream `size( float )`; Visual already has a two-argument `size`. */
  public setMissileSize(size: number): void {
    this.x -= size / 2
    this.y -= size / 2
    this.width = this.height = size
  }

  private static missile(group: Group, from: number, to: number, callback: Callback | null): MagicMissile {
    const missile = group.recycle(MagicMissile) as MagicMissile
    missile.reset(from, to, callback)
    return missile
  }

  public static blueLight(group: Group, from: number, to: number, callback: Callback | null): void {
    MagicMissile.missile(group, from, to, callback).pour(MagicParticle.FACTORY, 0.01)
  }

  public static fire(group: Group, from: number, to: number, callback: Callback | null): void {
    const missile = MagicMissile.missile(group, from, to, callback)
    missile.setMissileSize(4)
    missile.pour(FlameParticle.FACTORY, 0.01)
  }

  public static earth(group: Group, from: number, to: number, callback: Callback | null): void {
    const missile = MagicMissile.missile(group, from, to, callback)
    missile.setMissileSize(2)
    missile.pour(EarthParticle.FACTORY, 0.01)
  }

  public static purpleLight(group: Group, from: number, to: number, callback: Callback | null): void {
    const missile = MagicMissile.missile(group, from, to, callback)
    missile.setMissileSize(2)
    missile.pour(PurpleParticle.MISSILE, 0.01)
  }

  public static whiteLight(group: Group, from: number, to: number, callback: Callback | null): void {
    const missile = MagicMissile.missile(group, from, to, callback)
    missile.setMissileSize(4)
    missile.pour(WhiteParticle.FACTORY, 0.01)
  }

  public static wool(group: Group, from: number, to: number, callback: Callback | null): void {
    skipped('MagicMissile.wool (needs WoolParticle) — using blueLight')
    MagicMissile.blueLight(group, from, to, callback)
  }

  public static poison(group: Group, from: number, to: number, callback: Callback | null): void {
    const missile = MagicMissile.missile(group, from, to, callback)
    missile.setMissileSize(3)
    missile.pour(PoisonParticle.MISSILE, 0.01)
  }

  public static foliage(group: Group, from: number, to: number, callback: Callback | null): void {
    const missile = MagicMissile.missile(group, from, to, callback)
    missile.setMissileSize(4)
    missile.pour(LeafParticle.GENERAL, 0.01)
  }

  public static slowness(group: Group, from: number, to: number, callback: Callback | null): void {
    MagicMissile.missile(group, from, to, callback).pour(SlowParticle.FACTORY, 0.01)
  }

  public static force(group: Group, from: number, to: number, callback: Callback | null): void {
    const missile = MagicMissile.missile(group, from, to, callback)
    missile.setMissileSize(0)
    missile.pour(ForceParticle.FACTORY, 0.01)
  }

  public static coldLight(group: Group, from: number, to: number, callback: Callback | null): void {
    const missile = MagicMissile.missile(group, from, to, callback)
    missile.setMissileSize(4)
    missile.pour(ColdParticle.FACTORY, 0.01)
  }

  public static shadow(group: Group, from: number, to: number, callback: Callback | null): void {
    const missile = MagicMissile.missile(group, from, to, callback)
    missile.setMissileSize(4)
    missile.pour(ShadowParticle.MISSILE, 0.01)
  }

  public override update(): void {
    super.update()
    if (this.on) {
      const d = Game.elapsed
      this.x += this.sx * d
      this.y += this.sy * d
      if ((this.flightTime -= d) <= 0) {
        this.on = false
        this.callback?.call()
      }
    }
  }
}

/** Upstream `MagicMissile.MagicParticle`. */
export class MagicParticle extends PixelParticle {
  public static readonly FACTORY: Factory = new (class extends Factory {
    public emit(emitter: Emitter, _index: number, x: number, y: number): void {
      ;(emitter.recycle(MagicParticle) as MagicParticle).reset(x, y)
    }

    public override lightMode(): boolean {
      return true
    }
  })()

  constructor() {
    super()

    this.setColor(0x88ccff)
    this.lifespan = 0.5

    this.speed.set(Random.FloatRange(-10, +10), Random.FloatRange(-10, +10))
  }

  public override reset(x: number, y: number): void {
    this.revive()

    this.x = x
    this.y = y

    this.left = this.lifespan
  }

  public override update(): void {
    super.update()
    // alpha: 1 -> 0; size: 1 -> 4
    this.size(4 - (this.am = this.left / this.lifespan) * 3)
  }
}

/** Upstream `MagicMissile.EarthParticle`. */
export class EarthParticle extends Shrinking {
  public static readonly FACTORY: Factory = new (class extends Factory {
    public emit(emitter: Emitter, _index: number, x: number, y: number): void {
      ;(emitter.recycle(EarthParticle) as EarthParticle).reset(x, y)
    }
  })()

  constructor() {
    super()

    this.lifespan = 0.5

    this.setColor(ColorMath.random(0x555555, 0x777766))

    this.acc.set(0, +40)
  }

  public override reset(x: number, y: number): void {
    this.revive()

    this.x = x
    this.y = y

    this.left = this.lifespan
    this.particleSize = 4

    this.speed.set(Random.FloatRange(-10, +10), Random.FloatRange(-10, +10))
  }
}

/** Upstream `MagicMissile.WhiteParticle`. */
export class WhiteParticle extends PixelParticle {
  public static readonly FACTORY: Factory = new (class extends Factory {
    public emit(emitter: Emitter, _index: number, x: number, y: number): void {
      ;(emitter.recycle(WhiteParticle) as WhiteParticle).reset(x, y)
    }

    public override lightMode(): boolean {
      return true
    }
  })()

  constructor() {
    super()

    this.lifespan = 0.4

    this.am = 0.5
  }

  public override reset(x: number, y: number): void {
    this.revive()

    this.x = x
    this.y = y

    this.left = this.lifespan
  }

  public override update(): void {
    super.update()
    // size: 3 -> 0
    this.size((this.left / this.lifespan) * 3)
  }
}

/** Upstream `MagicMissile.SlowParticle`. */
export class SlowParticle extends PixelParticle {
  private emitter: Emitter | null = null

  public static readonly FACTORY: Factory = new (class extends Factory {
    public emit(emitter: Emitter, _index: number, x: number, y: number): void {
      ;(emitter.recycle(SlowParticle) as SlowParticle).resetFrom(x, y, emitter)
    }

    public override lightMode(): boolean {
      return true
    }
  })()

  constructor() {
    super()

    this.lifespan = 0.6

    this.setColor(0x664422)
    this.size(2)
  }

  /** Upstream `reset( float, float, Emitter )`; the name differs to keep the signatures apart. */
  public resetFrom(x: number, y: number, emitter: Emitter): void {
    this.revive()

    this.x = x
    this.y = y
    this.emitter = emitter

    this.left = this.lifespan

    this.acc.setBoth(0)
    this.speed.set(Random.FloatRange(-20, +20), Random.FloatRange(-20, +20))
  }

  public override update(): void {
    super.update()

    this.am = this.left / this.lifespan
    if (this.emitter !== null) {
      this.acc.set((this.emitter.x - this.x) * 10, (this.emitter.y - this.y) * 10)
    }
  }
}

/** Upstream `MagicMissile.ForceParticle`. */
export class ForceParticle extends Shrinking {
  public static readonly FACTORY: Factory = new (class extends Factory {
    public emit(emitter: Emitter, index: number, x: number, y: number): void {
      ;(emitter.recycle(ForceParticle) as ForceParticle).resetAt(index, x, y)
    }
  })()

  /** Upstream `reset( int, float, float )`; PixelParticle's own reset takes five arguments. */
  public resetAt(index: number, x: number, y: number): void {
    super.reset(x, y, 0xffffff, 8, 0.5)

    this.speed.polar((PointF.PI2 / 8) * index, 12)
    this.x -= this.speed.x * this.lifespan
    this.y -= this.speed.y * this.lifespan
  }

  public override update(): void {
    super.update()

    this.am = (1 - this.left / this.lifespan) / 2
  }
}

/** Upstream `MagicMissile.ColdParticle`. */
export class ColdParticle extends Shrinking {
  public static readonly FACTORY: Factory = new (class extends Factory {
    public emit(emitter: Emitter, _index: number, x: number, y: number): void {
      ;(emitter.recycle(ColdParticle) as ColdParticle).reset(x, y)
    }

    public override lightMode(): boolean {
      return true
    }
  })()

  constructor() {
    super()

    this.lifespan = 0.6

    this.setColor(0x2244ff)
  }

  public override reset(x: number, y: number): void {
    this.revive()

    this.x = x
    this.y = y

    this.left = this.lifespan
    this.particleSize = 8
  }

  public override update(): void {
    super.update()

    this.am = 1 - this.left / this.lifespan
  }
}
