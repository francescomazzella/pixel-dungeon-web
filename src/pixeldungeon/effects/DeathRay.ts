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
import { Image } from '@/watabou/noosa/Image'
import { Sample } from '@/watabou/noosa/audio/Sample'
import type { PointF } from '@/watabou/utils/PointF'
import { Assets } from '@/pixeldungeon/Assets'
import { Effects } from './Effects'

/** Degrees per radian, as upstream spells it. */
const A = 180 / Math.PI

const DURATION = 0.5

/**
 * The beam a wand of disintegration leaves behind: one sprite stretched along
 * the shot and squashed flat as it fades. Drawn additively, like every other
 * light in the game.
 */
export class DeathRay extends Image {
  private timeLeft = 0

  constructor(s: PointF, e: PointF) {
    super()
    this.copy(Effects.get('RAY'))

    this.origin.set(0, this.height / 2)
    this.x = s.x - this.origin.x
    this.y = s.y - this.origin.y

    const dx = e.x - s.x
    const dy = e.y - s.y

    this.angle = Math.atan2(dy, dx) * A
    this.scale.x = Math.sqrt(dx * dx + dy * dy) / this.width

    Sample.INSTANCE.play(Assets.SND_RAY)

    this.timeLeft = DURATION
  }

  public override update(): void {
    super.update()

    const p = this.timeLeft / DURATION
    this.setAlpha(p)
    // Keeps its length and loses its thickness.
    this.scale.set(this.scale.x, p)

    this.timeLeft -= Game.elapsed
    if (this.timeLeft <= 0) {
      this.killAndErase()
    }
  }

  public override draw(): void {
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE)
    super.draw()
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
  }
}
