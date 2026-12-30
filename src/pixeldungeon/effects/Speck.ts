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
import type { RectF } from '@/java/RectF'
import { Game } from '@/watabou/noosa/Game'
import { Image } from '@/watabou/noosa/Image'
import { TextureFilm } from '@/watabou/noosa/TextureFilm'
import { Emitter, Factory } from '@/watabou/noosa/particles/Emitter'
import { PointF } from '@/watabou/utils/PointF'
import { Assets } from '@/pixeldungeon/Assets'

/**
 * The one sprite-sheet particle the whole game shares: a small image whose
 * frame, motion and fade are picked by `type`.
 */
export class Speck extends Image {
  public static readonly HEALING = 0
  public static readonly STAR = 1
  public static readonly LIGHT = 2
  public static readonly QUESTION = 3
  public static readonly UP = 4
  public static readonly SCREAM = 5
  public static readonly BONE = 6
  public static readonly WOOL = 7
  public static readonly ROCK = 8
  public static readonly NOTE = 9
  public static readonly CHANGE = 10
  public static readonly HEART = 11
  public static readonly BUBBLE = 12
  public static readonly STEAM = 13
  public static readonly COIN = 14

  public static readonly DISCOVER = 101
  public static readonly EVOKE = 102
  public static readonly MASTERY = 103
  public static readonly KIT = 104
  public static readonly RATTLE = 105
  public static readonly JET = 106
  public static readonly TOXIC = 107
  public static readonly PARALYSIS = 108
  public static readonly DUST = 109
  public static readonly FORGE = 110
  public static readonly CONFUSION = 111

  private static readonly SIZE = 7

  private type = 0
  private lifespan = 0
  private left = 0

  private static film: TextureFilm | null = null

  private static readonly factories = new Map<number, Factory>()

  constructor() {
    super()

    this.setTexture(Assets.SPECKS)
    if (Speck.film === null) {
      Speck.film = TextureFilm.grid(this.texture, Speck.SIZE, Speck.SIZE)
    }

    this.origin.setBoth(Speck.SIZE / 2)
  }

  public reset(index: number, x: number, y: number, type: number): void {
    this.revive()

    const film = Speck.film as TextureFilm

    this.type = type
    switch (type) {
      case Speck.DISCOVER:
        this.frame(film.get(Speck.LIGHT) as RectF)
        break
      case Speck.EVOKE:
      case Speck.MASTERY:
      case Speck.KIT:
      case Speck.FORGE:
        this.frame(film.get(Speck.STAR) as RectF)
        break
      case Speck.RATTLE:
        this.frame(film.get(Speck.BONE) as RectF)
        break
      case Speck.JET:
      case Speck.TOXIC:
      case Speck.PARALYSIS:
      case Speck.CONFUSION:
      case Speck.DUST:
        this.frame(film.get(Speck.STEAM) as RectF)
        break
      default:
        this.frame(film.get(type) as RectF)
    }

    this.x = x - this.origin.x
    this.y = y - this.origin.y

    this.resetColor()
    this.scale.setBoth(1)
    this.speed.setBoth(0)
    this.acc.setBoth(0)
    this.angle = 0
    this.angularSpeed = 0

    switch (type) {
      case Speck.HEALING:
        this.speed.set(0, -20)
        this.lifespan = 1
        break

      case Speck.STAR:
        this.speed.polar(VisualRandom.FloatMax(2 * 3.1415926), VisualRandom.FloatMax(128))
        this.acc.set(0, 128)
        this.angle = VisualRandom.FloatMax(360)
        this.angularSpeed = VisualRandom.FloatRange(-360, +360)
        this.lifespan = 1
        break

      case Speck.FORGE:
        this.speed.polar(-VisualRandom.FloatMax(3.1415926), VisualRandom.FloatMax(64))
        this.acc.set(0, 128)
        this.angle = VisualRandom.FloatMax(360)
        this.angularSpeed = VisualRandom.FloatRange(-360, +360)
        this.lifespan = 0.51
        break

      case Speck.EVOKE:
        this.speed.polar(-VisualRandom.FloatMax(3.1415926), 50)
        this.acc.set(0, 50)
        this.angle = VisualRandom.FloatMax(360)
        this.angularSpeed = VisualRandom.FloatRange(-180, +180)
        this.lifespan = 1
        break

      case Speck.KIT:
        this.speed.polar((index * 3.1415926) / 5, 50)
        this.acc.set(-this.speed.x, -this.speed.y)
        this.angle = index * 36
        this.angularSpeed = 360
        this.lifespan = 1
        break

      case Speck.MASTERY:
        this.speed.set(
          VisualRandom.Int(2) === 0 ? VisualRandom.FloatRange(-128, -64) : VisualRandom.FloatRange(+64, +128),
          0,
        )
        this.angularSpeed = this.speed.x < 0 ? -180 : +180
        this.acc.set(-this.speed.x, 0)
        this.lifespan = 0.5
        break

      case Speck.LIGHT:
        this.angle = VisualRandom.FloatMax(360)
        this.angularSpeed = 90
        this.lifespan = 1
        break

      case Speck.DISCOVER:
        this.angle = VisualRandom.FloatMax(360)
        this.angularSpeed = 90
        this.lifespan = 0.5
        this.am = 0
        break

      case Speck.QUESTION:
        this.lifespan = 0.8
        break

      case Speck.UP:
        this.speed.set(0, -20)
        this.lifespan = 1
        break

      case Speck.SCREAM:
        this.lifespan = 0.9
        break

      case Speck.BONE:
        this.lifespan = 0.2
        this.speed.polar(VisualRandom.FloatMax(2 * 3.1415926), 24 / this.lifespan)
        this.acc.set(0, 128)
        this.angle = VisualRandom.FloatMax(360)
        this.angularSpeed = 360
        break

      case Speck.RATTLE:
        this.lifespan = 0.5
        this.speed.set(0, -200)
        this.acc.set(0, (-2 * this.speed.y) / this.lifespan)
        this.angle = VisualRandom.FloatMax(360)
        this.angularSpeed = 360
        break

      case Speck.WOOL:
        this.lifespan = 0.5
        this.speed.set(0, -50)
        this.angle = VisualRandom.FloatMax(360)
        this.angularSpeed = VisualRandom.FloatRange(-360, +360)
        break

      case Speck.ROCK:
        this.angle = VisualRandom.FloatMax(360)
        this.angularSpeed = VisualRandom.FloatRange(-360, +360)
        this.scale.setBoth(VisualRandom.FloatRange(1, 2))
        this.speed.set(0, 64)
        this.lifespan = 0.2
        this.y -= this.speed.y * this.lifespan
        break

      case Speck.NOTE:
        this.angularSpeed = VisualRandom.FloatRange(-30, +30)
        this.speed.polar((this.angularSpeed - 90) * PointF.G2R, 30)
        this.lifespan = 1
        break

      case Speck.CHANGE:
        this.angle = VisualRandom.FloatMax(360)
        this.speed.polar((this.angle - 90) * PointF.G2R, VisualRandom.FloatRange(4, 12))
        this.lifespan = 1.5
        break

      case Speck.HEART:
        this.speed.set(VisualRandom.IntBetween(-10, +10), -40)
        this.angularSpeed = VisualRandom.FloatRange(-45, +45)
        this.lifespan = 1
        break

      case Speck.BUBBLE:
        this.speed.set(0, -15)
        this.scale.setBoth(VisualRandom.FloatRange(0.8, 1))
        this.lifespan = VisualRandom.FloatRange(0.8, 1.5)
        break

      case Speck.STEAM:
        this.speed.y = -VisualRandom.FloatRange(20, 30)
        this.angularSpeed = VisualRandom.FloatMax(+180)
        this.angle = VisualRandom.FloatMax(360)
        this.lifespan = 1
        break

      case Speck.JET:
        this.speed.y = +32
        this.acc.y = -64
        this.angularSpeed = VisualRandom.FloatRange(180, 360)
        this.angle = VisualRandom.FloatMax(360)
        this.lifespan = 0.5
        break

      case Speck.TOXIC:
        this.hardlightColor(0x50ff60)
        this.angularSpeed = 30
        this.angle = VisualRandom.FloatMax(360)
        this.lifespan = VisualRandom.FloatRange(1, 3)
        break

      case Speck.PARALYSIS:
        this.hardlightColor(0xffff66)
        this.angularSpeed = -30
        this.angle = VisualRandom.FloatMax(360)
        this.lifespan = VisualRandom.FloatRange(1, 3)
        break

      case Speck.CONFUSION:
        this.hardlightColor(VisualRandom.Int(0x1000000) | 0x000080)
        this.angularSpeed = VisualRandom.FloatRange(-20, +20)
        this.angle = VisualRandom.FloatMax(360)
        this.lifespan = VisualRandom.FloatRange(1, 3)
        break

      case Speck.DUST:
        this.hardlightColor(0xffff66)
        this.angle = VisualRandom.FloatMax(360)
        this.speed.polar(VisualRandom.FloatMax(2 * 3.1415926), VisualRandom.FloatRange(16, 48))
        this.lifespan = 0.5
        break

      case Speck.COIN:
        this.speed.polar(-PointF.PI * VisualRandom.FloatRange(0.3, 0.7), VisualRandom.FloatRange(48, 96))
        this.acc.y = 256
        this.lifespan = (-this.speed.y / this.acc.y) * 2
        break
    }

    this.left = this.lifespan
  }

  public override update(): void {
    super.update()

    this.left -= Game.elapsed
    if (this.left <= 0) {
      this.kill()
    } else {
      // 0 -> 1
      const p = 1 - this.left / this.lifespan

      switch (this.type) {
        case Speck.STAR:
        case Speck.FORGE:
          this.scale.setBoth(1 - p)
          this.am = p < 0.2 ? p * 5 : (1 - p) * 1.25
          break

        case Speck.KIT:
        case Speck.MASTERY:
          this.am = 1 - p * p
          break

        case Speck.EVOKE:
        case Speck.HEALING:
          this.am = p < 0.5 ? 1 : 2 - p * 2
          break

        case Speck.LIGHT:
          this.am = this.scale.setBoth(p < 0.2 ? p * 5 : (1 - p) * 1.25).x
          break

        case Speck.DISCOVER:
          this.am = 1 - p
          this.scale.setBoth((p < 0.5 ? p : 1 - p) * 2)
          break

        case Speck.QUESTION:
          this.scale.setBoth(Math.sqrt(p < 0.5 ? p : 1 - p) * 3)
          break

        case Speck.UP:
          this.scale.setBoth(Math.sqrt(p < 0.5 ? p : 1 - p) * 2)
          break

        case Speck.SCREAM:
          this.am = Math.sqrt((p < 0.5 ? p : 1 - p) * 2)
          this.scale.setBoth(p * 7)
          break

        case Speck.BONE:
        case Speck.RATTLE:
          this.am = p < 0.9 ? 1 : (1 - p) * 10
          break

        case Speck.ROCK:
          this.am = p < 0.2 ? p * 5 : 1
          break

        case Speck.NOTE:
          this.am = 1 - p * p
          break

        case Speck.WOOL:
          this.scale.setBoth(1 - p)
          break

        case Speck.CHANGE:
          this.am = Math.sqrt((p < 0.5 ? p : 1 - p) * 2)
          this.scale.y = (1 + p) * 0.5
          this.scale.x = this.scale.y * Math.cos(this.left * 15)
          break

        case Speck.HEART:
          this.scale.setBoth(1 - p)
          this.am = 1 - p * p
          break

        case Speck.BUBBLE:
          this.am = p < 0.2 ? p * 5 : 1
          break

        case Speck.STEAM:
        case Speck.TOXIC:
        case Speck.PARALYSIS:
        case Speck.CONFUSION:
        case Speck.DUST:
          this.am = p < 0.5 ? p : 1 - p
          this.scale.setBoth(1 + p * 2)
          break

        case Speck.JET:
          this.am = (p < 0.5 ? p : 1 - p) * 2
          this.scale.setBoth(p * 1.5)
          break

        case Speck.COIN:
          this.scale.x = Math.cos(this.left * 5)
          this.rm = this.gm = this.bm = (Math.abs(this.scale.x) + 1) * 0.5
          this.am = p < 0.9 ? 1 : (1 - p) * 10
          break
      }
    }
  }

  /** Upstream `factory( int )` and `factory( int, boolean )`. */
  public static factory(type: number, lightMode = false): Factory {
    let factory = Speck.factories.get(type)

    if (factory === undefined) {
      factory = new (class extends Factory {
        public emit(emitter: Emitter, index: number, x: number, y: number): void {
          const p = emitter.recycle(Speck) as Speck
          p.reset(index, x, y, type)
        }

        public override lightMode(): boolean {
          return lightMode
        }
      })()
      Speck.factories.set(type, factory)
    }

    return factory
  }
}
