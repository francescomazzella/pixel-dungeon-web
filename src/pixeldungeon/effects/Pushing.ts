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
import { Visual } from '@/watabou/noosa/Visual'
import type { PointF } from '@/watabou/utils/PointF'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Char } from '@/pixeldungeon/actors/Char'
import type { CharSprite } from '@/pixeldungeon/sprites/CharSprite'

/**
 * Shoves a creature's sprite from one cell to the next, holding up the turn
 * order until it lands — a swarm splitting, a creature knocked back.
 */
export class Pushing extends Actor {
  private sprite: CharSprite | null
  public readonly from: number
  public readonly to: number

  private effect: Effect | null = null

  constructor(ch: Char, from: number, to: number) {
    super()
    this.sprite = ch.sprite
    this.from = from
    this.to = to
  }

  protected override act(): boolean {
    if (this.sprite !== null) {
      if (this.effect === null) {
        this.effect = new Effect(this, this.sprite)
      }
      return false
    } else {
      Actor.remove(this)
      return true
    }
  }
}

/** Upstream `Pushing.Effect`, an inner class; the Pushing is passed in. */
class Effect extends Visual {
  private static readonly DELAY = 0.15

  private readonly pushing: Pushing
  private readonly sprite: CharSprite

  private end: PointF
  private delay = 0

  constructor(pushing: Pushing, sprite: CharSprite) {
    super(0, 0, 0, 0)

    this.pushing = pushing
    this.sprite = sprite

    this.setPoint(sprite.worldToCamera(pushing.from))
    this.end = sprite.worldToCamera(pushing.to)

    this.speed.set((2 * (this.end.x - this.x)) / Effect.DELAY, (2 * (this.end.y - this.y)) / Effect.DELAY)
    this.acc.set(-this.speed.x / Effect.DELAY, -this.speed.y / Effect.DELAY)

    this.delay = 0

    sprite.parent?.add(this)
  }

  public override update(): void {
    super.update()

    if ((this.delay += Game.elapsed) < Effect.DELAY) {
      this.sprite.x = this.x
      this.sprite.y = this.y
    } else {
      this.sprite.setPoint(this.end)

      this.killAndErase()
      Actor.remove(this.pushing)
      this.pushing.next()
    }
  }
}
