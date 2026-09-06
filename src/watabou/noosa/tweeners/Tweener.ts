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

import { Game } from '../Game'
import { Gizmo } from '../Gizmo'

export interface TweenerListener {
  onComplete(tweener: Tweener): void
}

/** A gizmo that drives a value from 0 to 1 over `interval` seconds, then kills itself. */
export abstract class Tweener extends Gizmo {
  public target: Gizmo | null

  public interval: number
  public elapsed: number

  public listener: TweenerListener | null = null

  constructor(target: Gizmo | null, interval: number) {
    super()

    this.target = target
    this.interval = interval

    this.elapsed = 0
  }

  public override update(): void {
    this.elapsed += Game.elapsed
    if (this.elapsed >= this.interval) {
      this.updateValues(1)
      this.onComplete()
      this.kill()
    } else {
      this.updateValues(this.elapsed / this.interval)
    }
  }

  protected onComplete(): void {
    if (this.listener !== null) {
      this.listener.onComplete(this)
    }
  }

  protected abstract updateValues(progress: number): void
}
