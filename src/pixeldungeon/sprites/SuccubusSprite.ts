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

import { Speck } from '@/pixeldungeon/effects/Speck'
import { ShadowParticle } from '@/pixeldungeon/effects/particles/ShadowParticle'
import { MobSprite } from './MobSprite'
import { registerClass } from '@/java/registry'

export class SuccubusSprite extends MobSprite {
  constructor() {
    super()
    this.useLook('sprites.SuccubusSprite')

    this.play(this.idleAnim)
  }

  public override die(): void {
    super.die()

    this.emitter()?.burst(Speck.factory(Speck.HEART), 6)
    this.emitter()?.burst(ShadowParticle.UP, 8)
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.SuccubusSprite', SuccubusSprite)
