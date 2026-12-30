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

import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { MobSprite } from './MobSprite'
import { registerClass } from '@/java/registry'

export class UndeadSprite extends MobSprite {
  constructor() {
    super()
    this.useLook('sprites.UndeadSprite')

    this.play(this.idleAnim)
  }

  public override die(): void {
    super.die()

    if (this.ch !== null && Dungeon.visible[this.ch.pos]) {
      this.emitter()?.burst(Speck.factory(Speck.BONE), 3)
    }
  }

  public override blood(): number {
    return 0xffcccccc
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.UndeadSprite', UndeadSprite)
