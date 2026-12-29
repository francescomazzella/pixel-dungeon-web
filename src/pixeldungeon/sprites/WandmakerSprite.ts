/*
 * Pixel Dungeon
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

import { gl } from '@/watabou/gl/context'
import { Game } from '@/watabou/noosa/Game'
import { Animation } from '@/watabou/noosa/MovieClip'
import { TextureFilm } from '@/watabou/noosa/TextureFilm'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Assets } from '@/pixeldungeon/Assets'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Halo, RADIUS } from '@/pixeldungeon/effects/Halo'
import { ElmoParticle } from '@/pixeldungeon/effects/particles/ElmoParticle'
import { MobSprite } from './MobSprite'
import { registerClass } from '@/java/registry'

/** The old wandmaker, inside the magic shield that makes him untouchable. */
export class WandmakerSprite extends MobSprite {
  private shield: Shield | null = null

  constructor() {
    super()

    this.setTexture(Assets.MAKER)

    const frames = TextureFilm.grid(this.texture, 12, 14)

    this.idleAnim = new Animation(10, true).framesFrom(
      frames,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      1,
      2,
      3,
      3,
      3,
      3,
      3,
      3,
      2,
      1,
    )
    this.runAnim = new Animation(20, true).framesFrom(frames, 0)
    this.dieAnim = new Animation(20, false).framesFrom(frames, 0)

    this.play(this.idleAnim)
  }

  public override link(ch: Char): void {
    super.link(ch)

    if (this.shield === null) {
      this.shield = new Shield(this)
      this.parent?.add(this.shield)
    }
  }

  /** He does not die: the shield swells and fades, and he is gone in a puff. */
  public override die(): void {
    super.die()

    this.shield?.putOut()
    this.emitter()?.start(ElmoParticle.FACTORY, 0.03, 60)

    if (this.visible) {
      Sample.INSTANCE.play(Assets.SND_BURNING)
    }
  }
}

/** Upstream `WandmakerSprite.Shield`: a halo that follows him, drawn additively. */
class Shield extends Halo {
  private phase = 1

  constructor(private readonly owner: WandmakerSprite) {
    super(14, 0xbbaacc, 1)

    this.am = -1
    this.aa = +1
  }

  public override update(): void {
    super.update()

    if (this.phase < 1) {
      if ((this.phase -= Game.elapsed) <= 0) {
        this.killAndErase()
      } else {
        const s = ((2 - this.phase) * this.radius) / RADIUS
        this.scale.set(s, s)
        this.am = this.phase * -1
        this.aa = this.phase * +1
      }
    }

    if ((this.visible = this.owner.visible)) {
      const p = this.owner.center()
      this.pointAt(p.x, p.y)
    }
  }

  public override draw(): void {
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE)
    super.draw()
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
  }

  public putOut(): void {
    this.phase = 0.999
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.WandmakerSprite', WandmakerSprite)
