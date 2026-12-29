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
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { ResultDescriptions } from '@/pixeldungeon/ResultDescriptions'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Light } from '@/pixeldungeon/actors/buffs/Light'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { PurpleParticle } from '@/pixeldungeon/effects/particles/PurpleParticle'
import { Dewdrop } from '@/pixeldungeon/items/Dewdrop'
import { Ballistica } from '@/pixeldungeon/mechanics/Ballistica'
import { bindLate } from '@/pixeldungeon/late'
import { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Char } from '../Char'
import { Mob } from './Mob'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_DEATHGAZE_KILLED = (): string => text('actors.mobs.Eye.TXT_DEATHGAZE_KILLED')

/**
 * A beam that does not stop at its target: everything standing along the line
 * is hit, allies included.
 */
export class Eye extends Mob {
  constructor() {
    super()
    this.useDef('Eye')
    // It glows, so it sees as far as a lit hero.
    this.viewDistance = Light.DISTANCE

    this.loot = new Dewdrop()
    this.lootChance = 0.5
  }

  private hitCell = 0

  public override canAttack(enemy: Char): boolean {
    // The ray passes through: it can fire at anything on the line, even past
    // something else standing in the way.
    this.hitCell = Ballistica.cast(this.pos, enemy.pos, true, false)
    for (let i = 1; i < Ballistica.distance; i++) {
      if (Ballistica.trace[i] === enemy.pos) {
        return true
      }
    }
    return false
  }

  public override doAttack(enemy: Char): boolean {
    this.spend(this.attackDelay())

    let rayVisible = false
    for (let i = 0; i < Ballistica.distance; i++) {
      if (Dungeon.visible[Ballistica.trace[i]]) {
        rayVisible = true
      }
    }

    if (rayVisible) {
      // The sprite draws the beam and calls back when it lands.
      this.sprite?.attack(this.hitCell)
      return false
    }

    this.attack(enemy)
    return true
  }

  public override attack(_enemy: Char): boolean {
    for (let i = 1; i < Ballistica.distance; i++) {
      const pos = Ballistica.trace[i]
      const ch = Actor.findChar(pos)
      if (ch === null) {
        continue
      }

      if (Char.hit(this, ch, true)) {
        ch.damage(Random.NormalIntRange(14, 20), this)

        if (Dungeon.visible[pos]) {
          ch.sprite?.flash()
          CellEmitter.center(pos)?.burst(PurpleParticle.BURST, Random.IntRange(1, 2))
        }

        if (!ch.isAlive() && ch === Dungeon.hero) {
          Dungeon.fail(Utils.format(ResultDescriptions.MOB, Utils.indefinite(this.name), Dungeon.depth))
          GLog.n(TXT_DEATHGAZE_KILLED(), this.name)
        }
      } else {
        ch.sprite?.showStatus(CharSprite.NEUTRAL, ch.defenseVerb())
      }
    }

    return true
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Eye', Eye)

// RingOfElements reaches Eye through `late`; see late.ts.
bindLate('Eye', Eye)
