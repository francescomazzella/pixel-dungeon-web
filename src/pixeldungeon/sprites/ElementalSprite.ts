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

import type { Char } from '@/pixeldungeon/actors/Char'
import { MobSprite } from './MobSprite'
import { registerClass } from '@/java/registry'

export class ElementalSprite extends MobSprite {
  constructor() {
    super()
    this.useLook('sprites.ElementalSprite')

    this.play(this.idleAnim)
  }

  /** It is on fire by definition, so the flame goes on as it is linked. */
  public override link(ch: Char): void {
    super.link(ch)
    this.add('BURNING')
  }

  public override die(): void {
    super.die()
    this.remove('BURNING')
  }

  public override blood(): number {
    return 0xffff7d13
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.ElementalSprite', ElementalSprite)
