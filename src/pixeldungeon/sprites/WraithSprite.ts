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

export class WraithSprite extends MobSprite {
  constructor() {
    super()

    this.setTexture(Assets.WRAITH)

    const frames = TextureFilm.grid(this.texture, 14, 15)

    this.idleAnim = new Animation(5, true).framesFrom(frames, 0, 1)

    this.runAnim = new Animation(10, true).framesFrom(frames, 0, 1)

    this.attackAnim = new Animation(10, false).framesFrom(frames, 0, 2, 3)

    this.dieAnim = new Animation(8, false).framesFrom(frames, 0, 4, 5, 6, 7)

    this.play(this.idleAnim)
  }

  public override blood(): number {
    return 0x88000000
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.WraithSprite', WraithSprite)
