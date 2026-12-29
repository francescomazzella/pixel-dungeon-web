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
import { Animation } from '@/watabou/noosa/MovieClip'
import { TextureFilm } from '@/watabou/noosa/TextureFilm'
import { Assets } from '@/pixeldungeon/Assets'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { ShaftParticle } from '@/pixeldungeon/effects/particles/ShaftParticle'
import { MobSprite } from './MobSprite'
import { registerClass } from '@/java/registry'

/** Drawn additively: a ghost is light, and should not occlude what is behind it. */
export class GhostSprite extends MobSprite {
  constructor() {
    super()

    this.setTexture(Assets.GHOST)

    const frames = TextureFilm.grid(this.texture, 14, 15)

    this.idleAnim = new Animation(5, true).framesFrom(frames, 0, 1)
    this.runAnim = new Animation(10, true).framesFrom(frames, 0, 1)
    this.dieAnim = new Animation(20, false).framesFrom(frames, 0)

    this.play(this.idleAnim)
  }

  public override draw(): void {
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE)
    super.draw()
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
  }

  /** Laid to rest: a shaft of light, and the soul going up it. */
  public override die(): void {
    super.die()
    this.emitter()?.start(ShaftParticle.FACTORY, 0.3, 4)
    this.emitter()?.start(Speck.factory(Speck.LIGHT), 0.2, 3)
  }

  public override blood(): number {
    return 0xffffff
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.GhostSprite', GhostSprite)
