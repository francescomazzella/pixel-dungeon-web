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
import { gl } from '@/watabou/gl/context'
import { Texture } from '@/watabou/gl/Texture'
import { Game } from '@/watabou/noosa/Game'
import { Group } from '@/watabou/noosa/Group'
import { Image } from '@/watabou/noosa/Image'
import { Emitter, Factory } from '@/watabou/noosa/particles/Emitter'
import { Shrinking } from '@/watabou/noosa/particles/PixelParticle'
import { Component } from '@/watabou/noosa/ui/Component'
import { ColorMath } from '@/watabou/utils/misc'
import { RectF } from '@/java/RectF'
import { Assets } from '@/pixeldungeon/Assets'

// The sheet is four frames side by side: two glows and two flame shapes.
const BLIGHT = new RectF(0, 0, 0.25, 1)
const FLIGHT = new RectF(0.25, 0, 0.5, 1)
const FLAME1 = new RectF(0.5, 0, 0.75, 1)
const FLAME2 = new RectF(0.75, 0, 1.0, 1)

const COLOR = 0xff66ff

/**
 * The torch that burns beside the title banner: two counter-rotating glows, a
 * column of rising flames, and the odd spark thrown off sideways.
 *
 * Drawn additively, so the glows pile up into white rather than occluding each
 * other -- the same swap Emitter makes for its light mode.
 */
export class Fireball extends Component {
  private bLight!: Image
  private fLight!: Image
  private emitter!: Emitter
  private sparks!: Group

  protected override createChildren(): void {
    this.sparks = new Group()
    this.add(this.sparks)

    this.bLight = new Image(Assets.FIREBALL)
    this.bLight.frame(BLIGHT)
    this.bLight.origin.set(this.bLight.width / 2, this.bLight.height / 2)
    this.bLight.angularSpeed = -90
    this.add(this.bLight)

    this.emitter = new Emitter()
    this.emitter.pour(
      new (class extends Factory {
        public emit(emitter: Emitter, _index: number, x: number, y: number): void {
          const p = emitter.recycle(Flame) as Flame
          p.resetFlame()
          p.x = x - p.width / 2
          p.y = y - p.height / 2
        }
      })(),
      0.1,
    )
    this.add(this.emitter)

    this.fLight = new Image(Assets.FIREBALL)
    this.fLight.frame(FLIGHT)
    this.fLight.origin.set(this.fLight.width / 2, this.fLight.height / 2)
    this.fLight.angularSpeed = 360
    this.add(this.fLight)

    // The glows are scaled well past their pixel size, so they are sampled
    // smoothly rather than blockily -- the one texture in the game that is.
    this.bLight.texture?.filter(Texture.LINEAR, Texture.LINEAR)
  }

  protected override layout(): void {
    this.bLight.x = this.x - this.bLight.width / 2
    this.bLight.y = this.y - this.bLight.height / 2

    this.emitter.pos(
      this.x - this.bLight.width / 4,
      this.y - this.bLight.height / 4,
      this.bLight.width / 2,
      this.bLight.height / 2,
    )

    this.fLight.x = this.x - this.fLight.width / 2
    this.fLight.y = this.y - this.fLight.height / 2
  }

  public override update(): void {
    super.update()

    if (VisualRandom.Float() < Game.elapsed) {
      const spark = this.sparks.recycle(Shrinking) as Shrinking
      spark.reset(this.x, this.y, ColorMath.random(COLOR, 0x66ff66), 2, VisualRandom.FloatRange(0.5, 1.0))
      spark.speed.set(VisualRandom.FloatRange(-40, +40), VisualRandom.FloatRange(-60, +20))
      spark.acc.set(0, +80)
      this.sparks.add(spark)
    }
  }

  public override draw(): void {
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE)
    super.draw()
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
  }
}

const LIFESPAN = 1
const SPEED = -40
const ACC = -20

/** One tongue of flame: rises, slows, swells in and fades out. */
export class Flame extends Image {
  private timeLeft = 0

  constructor() {
    super(Assets.FIREBALL)

    this.frame(VisualRandom.Int(2) === 0 ? FLAME1 : FLAME2)
    this.origin.set(this.width / 2, this.height / 2)
    this.acc.set(0, ACC)
  }

  /** Upstream's `reset()`; Image already has one with a different shape. */
  public resetFlame(): void {
    this.revive()
    this.timeLeft = LIFESPAN
    this.speed.set(0, SPEED)
  }

  public override update(): void {
    super.update()

    this.timeLeft -= Game.elapsed
    if (this.timeLeft <= 0) {
      this.kill()
    } else {
      const p = this.timeLeft / LIFESPAN
      this.scale.set(p, p)
      // A quick swell over the first fifth of its life, then a long fade.
      this.setAlpha(p > 0.8 ? (1 - p) * 5 : p * 1.25)
    }
  }
}
