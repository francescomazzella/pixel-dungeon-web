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
import { Random } from '@/watabou/utils/Random'
import { Assets } from '@/pixeldungeon/Assets'
import { MobSprite } from './MobSprite'
import { registerClass } from '@/java/registry'

/** The senior monk: the monk sheet's second row. */
export class SeniorSprite extends MobSprite {
  private kickAnim: Animation

  constructor() {
    super()

    this.setTexture(Assets.MONK)

    const frames = TextureFilm.grid(this.texture, 15, 14)

    this.idleAnim = new Animation(6, true).framesFrom(frames, 18, 17, 18, 19)

    this.runAnim = new Animation(15, true).framesFrom(frames, 28, 29, 30, 31, 32, 33)

    this.attackAnim = new Animation(12, false).framesFrom(frames, 20, 21, 20, 21)

    this.kickAnim = new Animation(10, false).framesFrom(frames, 22, 23, 22)

    this.dieAnim = new Animation(15, false).framesFrom(frames, 18, 24, 25, 25, 26, 27)

    this.play(this.idleAnim)
  }

  /** Three strikes in ten are a kick instead of a punch; both land the same. */
  public override attack(cell: number): void {
    super.attack(cell)
    if (Random.Float() < 0.3) {
      this.play(this.kickAnim)
    }
  }

  public override onComplete(anim: Animation): void {
    super.onComplete(anim === this.kickAnim ? this.attackAnim : anim)
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.SeniorSprite', SeniorSprite)
