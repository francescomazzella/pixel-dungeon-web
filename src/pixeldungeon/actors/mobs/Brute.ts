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

import { registerClass } from '@/java/registry'
import { idiv } from '@/java/lang'
import { Random } from '@/watabou/utils/Random'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Actor } from '../Actor'
import { Mob } from './Mob'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_ENRAGED = (): string => text('actors.mobs.Brute.TXT_ENRAGED')

/** Hits harder once it is nearly dead, and the state survives a save. */
export class Brute extends Mob {
  constructor() {
    super()
    this.useDef('Brute')
  }

  private enraged = false

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    // Not stored: upstream recomputes it from the health it loaded.
    this.enraged = this.HP < idiv(this.HT, 4)
  }

  public override damageRoll(): number {
    return this.enraged ? Random.NormalIntRange(10, 40) : Random.NormalIntRange(8, 18)
  }

  public override damage(dmg: number, src: unknown): void {
    super.damage(dmg, src)

    if (this.isAlive() && !this.enraged && this.HP < idiv(this.HT, 4)) {
      this.enraged = true
      this.spend(Actor.TICK)
      if (Dungeon.visible[this.pos]) {
        GLog.w(TXT_ENRAGED(), this.name)
        this.sprite?.showStatus(CharSprite.NEGATIVE, text('actors.mobs.Brute.damage.status1'))
      }
    }
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Brute', Brute)
