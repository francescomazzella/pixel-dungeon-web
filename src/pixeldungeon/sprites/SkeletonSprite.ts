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
import { Speck } from '@/pixeldungeon/effects/Speck'
import { late } from '@/pixeldungeon/late'
import { MobSprite } from './MobSprite'
import { registerClass } from '@/java/registry'

export class SkeletonSprite extends MobSprite {
  constructor() {
    super()

    this.setTexture(Assets.SKELETON)

    const frames = TextureFilm.grid(this.texture, 12, 15)

    this.idleAnim = new Animation(12, true).framesFrom(frames, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3)

    this.runAnim = new Animation(15, true).framesFrom(frames, 4, 5, 6, 7, 8, 9)

    this.attackAnim = new Animation(15, false).framesFrom(frames, 14, 15, 16)

    this.dieAnim = new Animation(12, false).framesFrom(frames, 10, 11, 12, 13)

    this.play(this.idleAnim)
  }

  public override die(): void {
    super.die()
    // Dungeon through `late`, as for every sprite; see late.ts.
    if (this.ch !== null && late.Dungeon.visible[this.ch.pos]) {
      this.emitter()?.burst(Speck.factory(Speck.BONE), 6)
    }
  }

  public override blood(): number {
    return 0xffcccccc
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.SkeletonSprite', SkeletonSprite)
