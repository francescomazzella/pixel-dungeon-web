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

export class ThiefSprite extends MobSprite {
  constructor() {
    super()

    this.setTexture(Assets.THIEF)

    const film = TextureFilm.grid(this.texture, 12, 13)

    this.idleAnim = new Animation(1, true).framesFrom(film, 0, 0, 0, 1, 0, 0, 0, 0, 1)

    this.runAnim = new Animation(15, true).framesFrom(film, 0, 0, 2, 3, 3, 4)

    this.dieAnim = new Animation(10, false).framesFrom(film, 5, 6, 7, 8, 9)

    this.attackAnim = new Animation(12, false).framesFrom(film, 10, 11, 12, 0)

    this.idle()
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.ThiefSprite', ThiefSprite)
