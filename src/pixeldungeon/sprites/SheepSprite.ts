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
import { MobSprite } from './MobSprite'
import { registerClass } from '@/java/registry'

export class SheepSprite extends MobSprite {
  constructor() {
    super()
    this.useLook('sprites.SheepSprite')

    this.runAnim = this.anim('idleAnim').clone()
    this.attackAnim = this.anim('idleAnim').clone()

    this.play(this.idleAnim)
    // Each sheep starts its chewing at a different point.
    this.curFrame = VisualRandom.Int(this.anim('idleAnim').frames.length)
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.SheepSprite', SheepSprite)
