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
import { Assets } from '@/pixeldungeon/Assets'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { MobSprite } from './MobSprite'
import { registerClass } from '@/java/registry'

export class DM300Sprite extends MobSprite {
  constructor() {
    super()

    this.setTexture(Assets.DM300)

    const frames = TextureFilm.grid(this.texture, 22, 20)

    this.idleAnim = new Animation(10, true).framesFrom(frames, 0, 1)

    this.runAnim = new Animation(10, true).framesFrom(frames, 2, 3)

    this.attackAnim = new Animation(15, false).framesFrom(frames, 4, 5, 6)

    // It dies by flickering half a dozen times before it finally goes.
    this.dieAnim = new Animation(20, false).framesFrom(frames, 0, 7, 0, 7, 0, 7, 0, 7, 0, 7, 0, 7, 8)

    this.play(this.idleAnim)
  }

  public override onComplete(anim: Animation): void {
    super.onComplete(anim)

    if (anim === this.dieAnim) {
      this.emitter()?.burst(Speck.factory(Speck.WOOL), 15)
    }
  }

  public override blood(): number {
    return 0xffffff88
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.DM300Sprite', DM300Sprite)
