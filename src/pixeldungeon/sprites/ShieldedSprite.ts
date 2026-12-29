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

/** The shielded brute: the brute sheet's second row. */
export class ShieldedSprite extends MobSprite {
  constructor() {
    super()

    this.setTexture(Assets.BRUTE)

    const frames = TextureFilm.grid(this.texture, 12, 16)

    this.idleAnim = new Animation(2, true).framesFrom(frames, 21, 21, 21, 22, 21, 21, 22, 22)

    this.runAnim = new Animation(12, true).framesFrom(frames, 25, 26, 27, 28)

    this.attackAnim = new Animation(12, false).framesFrom(frames, 23, 24)

    this.dieAnim = new Animation(12, false).framesFrom(frames, 29, 30, 31)

    this.play(this.idleAnim)
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.ShieldedSprite', ShieldedSprite)
