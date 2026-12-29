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
import { Random } from '@/watabou/utils/Random'
import { Assets } from '@/pixeldungeon/Assets'
import { MobSprite } from './MobSprite'
import { registerClass } from '@/java/registry'

export class MonkSprite extends MobSprite {
  private kickAnim!: Animation

  constructor() {
    super()

    this.setTexture(Assets.MONK)

    const frames = TextureFilm.grid(this.texture, 15, 14)

    this.idleAnim = new Animation(6, true).framesFrom(frames, 1, 0, 1, 2)

    this.runAnim = new Animation(15, true).framesFrom(frames, 11, 12, 13, 14, 15, 16)

    this.attackAnim = new Animation(12, false).framesFrom(frames, 3, 4, 3, 4)

    this.kickAnim = new Animation(10, false).framesFrom(frames, 5, 6, 5)

    this.dieAnim = new Animation(15, false).framesFrom(frames, 1, 7, 8, 8, 9, 10)

    this.play(this.idleAnim)
  }

  /** Half his strikes are a kick instead of a punch; both land the same. */
  public override attack(cell: number): void {
    super.attack(cell)
    if (Random.Float() < 0.5) {
      this.play(this.kickAnim)
    }
  }

  public override onComplete(anim: Animation): void {
    // A finished kick counts as a finished attack, so the blow lands either way.
    super.onComplete(anim === this.kickAnim ? this.attackAnim : anim)
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.MonkSprite', MonkSprite)
