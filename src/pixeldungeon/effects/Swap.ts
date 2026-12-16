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
import { Sample } from '@/watabou/noosa/audio/Sample'
import type { PointF } from '@/watabou/utils/PointF'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Mob } from '@/pixeldungeon/actors/mobs/Mob'
import { Level } from '@/pixeldungeon/levels/Level'
import type { CharSprite } from '@/pixeldungeon/sprites/CharSprite'

/**
 * Two characters trading places.
 *
 * It is an Actor rather than a plain effect because the swap is not finished
 * until both halves have flown: the positions change, and the cells are
 * pressed, only once the second sprite lands.
 */
export class Swap extends Actor {
  private ch1: Char
  private ch2: Char
  private eff1: SwapEffect | null
  private eff2: SwapEffect | null
  private delay: number

  constructor(ch1: Char, ch2: Char) {
    super()

    this.ch1 = ch1
    this.ch2 = ch2

    this.delay = Level.distance(ch1.pos, ch2.pos) * 0.1

    this.eff1 = new SwapEffect(this, ch1.sprite, ch1.pos, ch2.pos)
    this.eff2 = new SwapEffect(this, ch2.sprite, ch2.pos, ch1.pos)

    Sample.INSTANCE.play(Assets.SND_TELEPORT)
  }

  public override act(): boolean {
    return false
  }

  /** How long each half takes; the effects read it as they are built. */
  public flightTime(): number {
    return this.delay
  }

  public finish(eff: SwapEffect): void {
    if (eff === this.eff1) {
      this.eff1 = null
    }
    if (eff === this.eff2) {
      this.eff2 = null
    }

    if (this.eff1 !== null || this.eff2 !== null) {
      return
    }

    Actor.remove(this)
    this.next()

    const pos = this.ch1.pos
    this.ch1.pos = this.ch2.pos
    this.ch2.pos = pos

    // Each lands on its new cell, and whatever is there goes off under it.
    for (const ch of [this.ch1, this.ch2]) {
      if (ch.flying) {
        continue
      }
      if (ch instanceof Mob) {
        Dungeon.level.mobPress(ch)
      } else {
        Dungeon.level.press(ch.pos, ch)
      }
    }

    if (this.ch1 === Dungeon.hero || this.ch2 === Dungeon.hero) {
      Dungeon.observe()
    }
  }
}

/**
 * One half of the swap: an invisible Visual that the sprite is pinned to while
 * it coasts across, thrown hard and decelerating so it arrives just as the
 * delay runs out.
 *
 * Upstream this is a non-static inner class reading the Swap's `delay`; here
 * it takes the Swap as an argument, like every other inner class in this port.
 */
export class SwapEffect extends Visual {
  private swap: Swap
  private sprite: CharSprite | null
  private end: PointF
  private passed = 0

  constructor(swap: Swap, sprite: CharSprite | null, from: number, to: number) {
    super(0, 0, 0, 0)

    this.swap = swap
    this.sprite = sprite

    const delay = swap.flightTime()

    if (sprite === null) {
      // Headless: there is nothing to fly, so the half is already done.
      this.end = { x: 0, y: 0 } as PointF
      swap.finish(this)
      return
    }

    this.setPoint(sprite.worldToCamera(from))
    this.end = sprite.worldToCamera(to)

    this.speed.set((2 * (this.end.x - this.x)) / delay, (2 * (this.end.y - this.y)) / delay)
    this.acc.set(-this.speed.x / delay, -this.speed.y / delay)

    this.passed = 0

    sprite.parent?.add(this)
  }

  public override update(): void {
    super.update()

    const sprite = this.sprite
    if (sprite === null) {
      return
    }

    this.passed += Game.elapsed
    if (this.passed < this.swap.flightTime()) {
      sprite.x = this.x
      sprite.y = this.y
    } else {
      sprite.setPoint(this.end)
      this.killAndErase()
      this.swap.finish(this)
    }
  }
}
