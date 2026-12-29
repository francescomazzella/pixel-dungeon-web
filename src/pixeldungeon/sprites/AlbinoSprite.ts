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

import { Animation } from '@/watabou/noosa/MovieClip'
import { TextureFilm } from '@/watabou/noosa/TextureFilm'
import { Assets } from '@/pixeldungeon/Assets'
import { MobSprite } from './MobSprite'
import { registerClass } from '@/java/registry'

/** The albino rat: the rat sheet's second row. */
export class AlbinoSprite extends MobSprite {
  constructor() {
    super()

    this.setTexture(Assets.RAT)

    const frames = TextureFilm.grid(this.texture, 16, 15)

    this.idleAnim = new Animation(2, true).framesFrom(frames, 16, 16, 16, 17)

    this.runAnim = new Animation(10, true).framesFrom(frames, 22, 23, 24, 25, 26)

    this.attackAnim = new Animation(15, false).framesFrom(frames, 18, 19, 20, 21)

    this.dieAnim = new Animation(10, false).framesFrom(frames, 27, 28, 29, 30)

    this.play(this.idleAnim)
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.AlbinoSprite', AlbinoSprite)
