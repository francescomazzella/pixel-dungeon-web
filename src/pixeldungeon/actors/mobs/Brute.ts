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
import { Gold } from '@/pixeldungeon/items/Gold'
import { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { BruteSprite } from '@/pixeldungeon/sprites/BruteSprite'
import { GLog } from '@/pixeldungeon/utils/GLog'
import type { Char } from '../Char'
import { Actor } from '../Actor'
import { Mob } from './Mob'

const TXT_ENRAGED = '%s becomes enraged!'

/** Hits harder once it is nearly dead, and the state survives a save. */
export class Brute extends Mob {
  constructor() {
    super()

    this.name = 'gnoll brute'
    this.spriteClass = BruteSprite

    this.HP = this.HT = 40
    this.defenseSkillBase = 15

    this.EXP = 8
    this.maxLvl = 15

    this.loot = Gold
    this.lootChance = 0.5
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

  public override attackSkill(_target: Char): number {
    return 20
  }

  public override dr(): number {
    return 8
  }

  public override damage(dmg: number, src: unknown): void {
    super.damage(dmg, src)

    if (this.isAlive() && !this.enraged && this.HP < idiv(this.HT, 4)) {
      this.enraged = true
      this.spend(Actor.TICK)
      if (Dungeon.visible[this.pos]) {
        GLog.w(TXT_ENRAGED, this.name)
        this.sprite?.showStatus(CharSprite.NEGATIVE, 'enraged')
      }
    }
  }

  public override description(): string {
    return (
      'Brutes are the largest, strongest and toughest of all gnolls. When severely wounded, ' +
      'they go berserk, inflicting even more damage to their enemies.'
    )
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Brute', Brute)
