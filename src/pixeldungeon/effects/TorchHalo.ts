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

import { gl } from '@/watabou/gl/context'
import { Game } from '@/watabou/noosa/Game'
import type { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { Halo, RADIUS } from './Halo'

/**
 * The glow around a character carrying a light. It swells in over a second,
 * follows its owner, and shrinks back out when the light is put out.
 *
 * Drawn additively, so it brightens the floor rather than washing it grey.
 */
export class TorchHalo extends Halo {
  private target: CharSprite
  private phase = 0

  constructor(sprite: CharSprite) {
    super(24, 0xffddcc, 0.15)

    this.target = sprite
    this.am = 0
  }

  public override update(): void {
    super.update()

    if (this.phase < 0) {
      // Going out: phase runs from -1 back up to 0, then the halo erases.
      this.phase += Game.elapsed
      if (this.phase >= 0) {
        this.killAndErase()
      } else {
        const s = ((2 + this.phase) * this.radius) / RADIUS
        this.scale.set(s, s)
        this.am = -this.phase * this.haloBrightness
      }
    } else if (this.phase < 1) {
      this.phase += Game.elapsed
      if (this.phase >= 1) {
        this.phase = 1
      }
      const s = (this.phase * this.radius) / RADIUS
      this.scale.set(s, s)
      this.am = this.phase * this.haloBrightness
    }

    this.pointAt(this.target.x + this.target.width / 2, this.target.y + this.target.height / 2)
  }

  public override draw(): void {
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE)
    super.draw()
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
  }

  public putOut(): void {
    this.phase = -1
  }
}
