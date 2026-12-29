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

import { late } from '@/pixeldungeon/late'
import { Animation } from '@/watabou/noosa/MovieClip'
import { Tweener } from '@/watabou/noosa/tweeners/Tweener'
import { TextureFilm } from '@/watabou/noosa/TextureFilm'
import { Assets } from '@/pixeldungeon/Assets'
import { skipped } from '@/java/notPorted'
import { MobSprite } from './MobSprite'
import { registerClass } from '@/java/registry'

export class PiranhaSprite extends MobSprite {
  constructor() {
    super()

    this.setTexture(Assets.PIRANHA)

    const frames = TextureFilm.grid(this.texture, 12, 16)

    this.idleAnim = new Animation(8, true).framesFrom(frames, 0, 1, 2, 1)

    this.runAnim = new Animation(20, true).framesFrom(frames, 0, 1, 2, 1)

    this.attackAnim = new Animation(20, false).framesFrom(frames, 3, 4, 5, 6, 7, 8, 9, 10, 11)

    this.dieAnim = new Animation(4, false).framesFrom(frames, 12, 13, 14)

    this.play(this.idleAnim)
  }

  public override onComplete(arg: Tweener | Animation | null): void {
    super.onComplete(arg)

    // Upstream overrides only the Animation form of onComplete; see MobSprite.
    if (arg instanceof Tweener || arg === null) {
      return
    }

    if (arg === this.attackAnim && this.ch !== null) {
      late.GameScene.ripple(this.ch.pos)
    }
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.PiranhaSprite', PiranhaSprite)
