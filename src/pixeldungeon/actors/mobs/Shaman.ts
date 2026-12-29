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
import { Camera } from '@/watabou/noosa/Camera'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { ResultDescriptions } from '@/pixeldungeon/ResultDescriptions'
import { SparkParticle } from '@/pixeldungeon/effects/particles/SparkParticle'
import { Level } from '@/pixeldungeon/levels/Level'
import { LightningTrap } from '@/pixeldungeon/levels/traps/LightningTrap'
import { Ballistica } from '@/pixeldungeon/mechanics/Ballistica'
import { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { ShamanSprite } from '@/pixeldungeon/sprites/ShamanSprite'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Char } from '../Char'
import { Mob } from './Mob'
import { text } from '@/pixeldungeon/content/Strings'

const TIME_TO_ZAP = 2
const TXT_LIGHTNING_KILLED = (): string => text('actors.mobs.Shaman.TXT_LIGHTNING_KILLED')

/** Strikes from across the room with lightning, and hits harder in water. */
export class Shaman extends Mob {
  constructor() {
    super()
    this.useDef('Shaman')
  }

  /** Line of sight is enough: the bolt does not need an adjacent cell. */
  public override canAttack(enemy: Char): boolean {
    return Ballistica.cast(this.pos, enemy.pos, false, true) === enemy.pos
  }

  public override doAttack(enemy: Char): boolean {
    if (Level.distance(this.pos, enemy.pos) <= 1) {
      return super.doAttack(enemy)
    }

    const visible = Level.fieldOfView[this.pos] || Level.fieldOfView[enemy.pos]
    if (visible) {
      ;(this.sprite as ShamanSprite | null)?.zap(enemy.pos)
    }

    this.spend(TIME_TO_ZAP)

    if (Char.hit(this, enemy, true)) {
      let dmg = Random.IntBetween(2, 12)
      // Standing in water conducts it.
      if (Level.water[enemy.pos] && !enemy.flying) {
        dmg = Math.trunc(dmg * 1.5)
      }
      enemy.damage(dmg, LightningTrap.LIGHTNING)

      enemy.sprite?.centerEmitter()?.burst(SparkParticle.FACTORY, 3)
      enemy.sprite?.flash()

      if (enemy === Dungeon.hero) {
        Camera.main?.shake(2, 0.3)
        if (!enemy.isAlive()) {
          Dungeon.fail(Utils.format(ResultDescriptions.MOB, Utils.indefinite(this.name), Dungeon.depth))
          GLog.n(TXT_LIGHTNING_KILLED(), this.name)
        }
      }
    } else {
      enemy.sprite?.showStatus(CharSprite.NEUTRAL, enemy.defenseVerb())
    }

    return !visible
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Shaman', Shaman)
