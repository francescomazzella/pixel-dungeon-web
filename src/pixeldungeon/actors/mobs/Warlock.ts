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
import { bindLate } from '@/pixeldungeon/late'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { ResultDescriptions } from '@/pixeldungeon/ResultDescriptions'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Weakness } from '@/pixeldungeon/actors/buffs/Weakness'
import { Level } from '@/pixeldungeon/levels/Level'
import { Ballistica } from '@/pixeldungeon/mechanics/Ballistica'
import { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { WarlockSprite } from '@/pixeldungeon/sprites/WarlockSprite'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Char } from '../Char'
import { Mob } from './Mob'
import { text } from '@/pixeldungeon/content/Strings'

const TIME_TO_ZAP = 1
const TXT_SHADOWBOLT_KILLED = (): string => text('actors.mobs.Warlock.TXT_SHADOWBOLT_KILLED')

/**
 * Throws a shadow bolt from across the room, and weakens the hero as often as
 * not. The bolt lands when the missile arrives, not when the gesture ends --
 * which is why the damage lives in its own method rather than in doAttack.
 */
export class Warlock extends Mob {
  constructor() {
    super()
    this.useDef('Warlock')
  }

  public override canAttack(enemy: Char): boolean {
    return Ballistica.cast(this.pos, enemy.pos, false, true) === enemy.pos
  }

  public override doAttack(enemy: Char): boolean {
    if (Level.adjacent(this.pos, enemy.pos)) {
      return super.doAttack(enemy)
    }

    const visible = Level.fieldOfView[this.pos] || Level.fieldOfView[enemy.pos]
    if (visible) {
      // The sprite calls onZapComplete when its missile lands.
      ;(this.sprite as WarlockSprite | null)?.zap(enemy.pos)
    } else {
      this.zap()
    }
    return !visible
  }

  private zap(): void {
    this.spend(TIME_TO_ZAP)

    const enemy = this.enemy
    if (enemy === null) {
      return
    }

    if (Char.hit(this, enemy, true)) {
      if (enemy === Dungeon.hero && Random.Int(2) === 0) {
        Buff.prolong(enemy, Weakness, Weakness.duration(enemy))
      }

      const dmg = Random.IntBetween(12, 18)
      enemy.damage(dmg, this)

      if (!enemy.isAlive() && enemy === Dungeon.hero) {
        Dungeon.fail(Utils.format(ResultDescriptions.MOB, Utils.indefinite(this.name), Dungeon.depth))
        GLog.n(TXT_SHADOWBOLT_KILLED(), this.name)
      }
    } else {
      enemy.sprite?.showStatus(CharSprite.NEUTRAL, enemy.defenseVerb())
    }
  }

  /** Upstream's Callback: the sprite's missile has arrived. */
  public onZapComplete(): void {
    this.zap()
    this.next()
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Warlock', Warlock)

// RingOfElements reaches Warlock through `late`; see late.ts.
bindLate('Warlock', Warlock)
