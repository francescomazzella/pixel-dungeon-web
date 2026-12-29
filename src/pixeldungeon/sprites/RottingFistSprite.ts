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

import { Animation } from '@/watabou/noosa/MovieClip'
import { TextureFilm } from '@/watabou/noosa/TextureFilm'
import { Camera } from '@/watabou/noosa/Camera'
import { Assets } from '@/pixeldungeon/Assets'
import { MobSprite } from './MobSprite'
import { registerClass } from '@/java/registry'

const FALL_SPEED = 64

/** It strikes by rearing up and slamming down, which shakes the screen. */
export class RottingFistSprite extends MobSprite {
  constructor() {
    super()

    this.setTexture(Assets.ROTTING)

    const frames = TextureFilm.grid(this.texture, 24, 17)

    this.idleAnim = new Animation(2, true).framesFrom(frames, 0, 0, 1)

    this.runAnim = new Animation(3, true).framesFrom(frames, 0, 1)

    this.attackAnim = new Animation(2, false).framesFrom(frames, 0)

    this.dieAnim = new Animation(10, false).framesFrom(frames, 0, 2, 3, 4)

    this.play(this.idleAnim)
  }

  public override attack(cell: number): void {
    super.attack(cell)

    // Thrown upward, then pulled down four times as hard.
    this.speed.set(0, -FALL_SPEED)
    this.acc.set(0, FALL_SPEED * 4)
  }

  public override onComplete(anim: Animation): void {
    super.onComplete(anim)

    if (anim === this.attackAnim) {
      this.speed.set(0, 0)
      this.acc.set(0, 0)
      if (this.ch !== null) {
        this.place(this.ch.pos)
      }
      Camera.main?.shake(4, 0.2)
    }
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.RottingFistSprite', RottingFistSprite)
