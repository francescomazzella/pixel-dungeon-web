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
import { Game } from '@/watabou/noosa/Game'
import { Group } from '@/watabou/noosa/Group'
import { Image } from '@/watabou/noosa/Image'
import { Sample } from '@/watabou/noosa/audio/Sample'
import type { Callback } from '@/watabou/utils/misc'
import { Assets } from '@/pixeldungeon/Assets'
import { DungeonTilemap } from '@/pixeldungeon/DungeonTilemap'
import { Level } from '@/pixeldungeon/levels/Level'
import { Effects } from './Effects'

const DURATION = 0.3

/** Degrees per radian, as upstream spells it. */
const A = 180 / Math.PI

/**
 * A bolt arcing between a run of cells.
 *
 * Each leg is drawn as two stretched sprites meeting at a point jittered off
 * the midline, re-jittered every frame -- which is what makes it crackle
 * rather than sit still. Drawn additively, like every other light in the game.
 */
export class Lightning extends Group {
  private life = 0
  // Group already has a `length`; upstream's own field takes a longer name.
  private arcCount: number
  private cx: number[]
  private cy: number[]
  private arcsS: Image[]
  private arcsE: Image[]
  private callback: Callback | null

  constructor(cells: number[], length: number, callback: Callback | null) {
    super()

    this.callback = callback

    const proto = Effects.get('LIGHTNING')
    const ox = 0
    const oy = proto.height / 2

    this.arcCount = length
    this.cx = new Array<number>(length)
    this.cy = new Array<number>(length)

    for (let i = 0; i < length; i++) {
      const c = cells[i]
      this.cx[i] = ((c % Level.WIDTH) + 0.5) * DungeonTilemap.SIZE
      this.cy[i] = (Math.floor(c / Level.WIDTH) + 0.5) * DungeonTilemap.SIZE
    }

    this.arcsS = new Array<Image>(length - 1)
    this.arcsE = new Array<Image>(length - 1)

    for (let i = 0; i < length - 1; i++) {
      let arc = new Image()
      arc.copy(proto)
      this.arcsS[i] = arc
      arc.x = this.cx[i] - arc.origin.x
      arc.y = this.cy[i] - arc.origin.y
      arc.origin.set(ox, oy)
      this.add(arc)

      arc = new Image()
      arc.copy(proto)
      this.arcsE[i] = arc
      arc.origin.set(ox, oy)
      this.add(arc)
    }

    this.life = DURATION
    Sample.INSTANCE.play(Assets.SND_LIGHTNING)
  }

  public override update(): void {
    super.update()

    this.life -= Game.elapsed
    if (this.life < 0) {
      this.killAndErase()
      this.callback?.call()
      return
    }

    const alpha = this.life / DURATION

    for (let i = 0; i < this.arcCount - 1; i++) {
      const sx = this.cx[i]
      const sy = this.cy[i]
      const ex = this.cx[i + 1]
      const ey = this.cy[i + 1]

      // The kink in the middle of each leg, moved every frame.
      const x2 = (sx + ex) / 2 + VisualRandom.FloatRange(-4, +4)
      const y2 = (sy + ey) / 2 + VisualRandom.FloatRange(-4, +4)

      let dx = x2 - sx
      let dy = y2 - sy

      let arc = this.arcsS[i]
      arc.am = alpha
      arc.angle = Math.atan2(dy, dx) * A
      arc.scale.x = Math.sqrt(dx * dx + dy * dy) / arc.width

      dx = ex - x2
      dy = ey - y2

      arc = this.arcsE[i]
      arc.am = alpha
      arc.angle = Math.atan2(dy, dx) * A
      arc.scale.x = Math.sqrt(dx * dx + dy * dy) / arc.width
      arc.x = x2 - arc.origin.x
      // Upstream reads origin.x for the y offset too. Kept: origin is (0, h/2),
      // so this places the kink on the sprite's left edge either way.
      arc.y = y2 - arc.origin.x
    }
  }

  public override draw(): void {
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE)
    super.draw()
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
  }
}
