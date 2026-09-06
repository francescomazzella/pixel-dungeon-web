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
import { PseudoPixel } from '../PseudoPixel'

/** A single coloured pixel with a lifespan — the base of every particle effect. */
export class PixelParticle extends PseudoPixel {
  // Upstream names this field `size`, which would shadow PseudoPixel's size()
  // method. Here the field is renamed rather than the inherited method, which
  // ColorBlock, NinePatch and SkinnedBlock also declare.
  protected particleSize = 0

  protected lifespan = 0
  protected left = 0

  constructor() {
    super()

    this.origin.setBoth(+0.5)
  }

  public reset(x: number, y: number, color: number, size: number, lifespan: number): void {
    this.revive()

    this.x = x
    this.y = y

    this.setColor(color)
    this.particleSize = size
    this.size(size)

    this.left = this.lifespan = lifespan
  }

  public override update(): void {
    super.update()

    if ((this.left -= Game.elapsed) <= 0) {
      this.kill()
    }
  }
}

/** Upstream `PixelParticle.Shrinking`. */
export class Shrinking extends PixelParticle {
  public override update(): void {
    super.update()
    this.size((this.particleSize * this.left) / this.lifespan)
  }
}
