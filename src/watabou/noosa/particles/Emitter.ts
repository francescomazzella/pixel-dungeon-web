/*
 * Copyright (C) 2012-2015 Oleg Dolya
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
import { PointF } from '@/watabou/utils/PointF'
import { Game } from '../Game'
import { Group } from '../Group'
import type { Visual } from '../Visual'

/** Builds one particle per emission. Subclassed per effect in the game. */
export abstract class Factory {
  public abstract emit(emitter: Emitter, index: number, x: number, y: number): void

  public lightMode(): boolean {
    return false
  }
}

/**
 * A group that spawns particles over an area or across a target visual.
 *
 * `lightMode` swaps in additive blending for the duration of the draw, which is
 * how sparks and flames read as glowing.
 */
export class Emitter extends Group {
  protected lightMode = false

  public x = 0
  public y = 0
  public width = 0
  public height = 0

  protected target: Visual | null = null

  protected interval = 0
  protected quantity = 0

  public on = false

  public autoKill = true

  protected count = 0
  protected time = 0

  protected factory: Factory = null as unknown as Factory

  public pos(x: number, y: number, width = 0, height = 0): void {
    this.x = x
    this.y = y
    this.width = width
    this.height = height

    this.target = null
  }

  public posPoint(p: PointF): void {
    this.pos(p.x, p.y, 0, 0)
  }

  /** Upstream `pos( Visual target )`. */
  public posTarget(target: Visual): void {
    this.target = target
  }

  public burst(factory: Factory, quantity: number): void {
    this.start(factory, 0, quantity)
  }

  public pour(factory: Factory, interval: number): void {
    this.start(factory, interval, 0)
  }

  public start(factory: Factory, interval: number, quantity: number): void {
    this.factory = factory
    this.lightMode = factory.lightMode()

    this.interval = interval
    this.quantity = quantity

    this.count = 0
    this.time = VisualRandom.FloatMax(interval)

    this.on = true
  }

  public override update(): void {
    if (this.on) {
      this.time += Game.elapsed
      while (this.time > this.interval) {
        this.time -= this.interval
        this.emit(this.count++)
        if (this.quantity > 0 && this.count >= this.quantity) {
          this.on = false
          break
        }
      }
    } else if (this.autoKill && this.countLiving() === 0) {
      this.kill()
    }

    super.update()
  }

  protected emit(index: number): void {
    if (this.target === null) {
      this.factory.emit(
        this,
        index,
        this.x + VisualRandom.FloatMax(this.width),
        this.y + VisualRandom.FloatMax(this.height),
      )
    } else {
      this.factory.emit(
        this,
        index,
        this.target.x + VisualRandom.FloatMax(this.target.width),
        this.target.y + VisualRandom.FloatMax(this.target.height),
      )
    }
  }

  public override draw(): void {
    if (this.lightMode) {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE)
      super.draw()
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
    } else {
      super.draw()
    }
  }
}
