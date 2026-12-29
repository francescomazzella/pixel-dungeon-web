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
import { Splash } from '@/pixeldungeon/effects/Splash'
import { MobSprite } from './MobSprite'
import { registerClass } from '@/java/registry'

export class YogSprite extends MobSprite {
  constructor() {
    super()

    this.setTexture(Assets.YOG)

    const frames = TextureFilm.grid(this.texture, 20, 19)

    // It never moves, so idle is the whole performance: three eyes blinking.
    this.idleAnim = new Animation(10, true).framesFrom(frames, 0, 1, 2, 2, 1, 0, 3, 4, 4, 3, 0, 5, 6, 6, 5)

    this.runAnim = new Animation(12, true).framesFrom(frames, 0)

    this.attackAnim = new Animation(12, false).framesFrom(frames, 0)

    this.dieAnim = new Animation(10, false).framesFrom(frames, 0, 7, 8, 9)

    this.play(this.idleAnim)
  }

  public override die(): void {
    super.die()
    Splash.at(this.center(), this.blood(), 12)
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.YogSprite', YogSprite)
