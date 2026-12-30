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

import { VisualRandom } from '@/watabou/utils/VisualRandom'
import { Animation } from '@/watabou/noosa/MovieClip'
import { MobSprite } from './MobSprite'
import { registerClass } from '@/java/registry'

/** The senior monk: the monk sheet's second row. */
export class SeniorSprite extends MobSprite {
  private kickAnim!: Animation

  constructor() {
    super()
    this.useLook('sprites.SeniorSprite')

    this.play(this.idleAnim)
  }

  /** Three strikes in ten are a kick instead of a punch; both land the same. */
  public override attack(cell: number): void {
    super.attack(cell)
    if (VisualRandom.Float() < 0.3) {
      this.play(this.kickAnim)
    }
  }

  public override onComplete(anim: Animation): void {
    super.onComplete(anim === this.kickAnim ? this.attackAnim : anim)
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.SeniorSprite', SeniorSprite)
