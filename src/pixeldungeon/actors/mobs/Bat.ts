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

import { skipped } from '@/java/notPorted'
import { registerClass } from '@/java/registry'
import type { Type } from '@/java/lang'
import { Random } from '@/watabou/utils/Random'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { PotionOfHealing } from '@/pixeldungeon/items/potions/PotionOfHealing'
import { BatSprite } from '@/pixeldungeon/sprites/BatSprite'
import type { Char } from '../Char'
import { Mob } from './Mob'

/** Drinks what it takes off you: every hit that lands heals it by as much. */
export class Bat extends Mob {
  constructor() {
    super()

    this.name = 'vampire bat'
    this.spriteClass = BatSprite

    this.HP = this.HT = 30
    this.defenseSkillBase = 15
    this.baseSpeed = 2

    this.EXP = 7
    this.maxLvl = 15

    this.flying = true

    this.loot = new PotionOfHealing()
    this.lootChance = 0.125
  }

  public override damageRoll(): number {
    return Random.NormalIntRange(6, 12)
  }

  public override attackSkill(_target: Char): number {
    return 16
  }

  public override dr(): number {
    return 4
  }

  public override defenseVerb(): string {
    return 'evaded'
  }

  public override attackProc(_enemy: Char, damage: number): number {
    const reg = Math.min(damage, this.HT - this.HP)

    if (reg > 0) {
      this.HP += reg
      this.sprite?.emitter()?.burst(Speck.factory(Speck.HEALING), 1)
    }

    return damage
  }

  public override description(): string {
    return (
      'These brisk and tenacious inhabitants of cave domes may defeat much larger opponents by ' +
      'replenishing their health with each successful attack.'
    )
  }

  private static resistanceSet: Set<Type> | null = null

  public override resistances(): Set<Type> {
    if (Bat.resistanceSet === null) {
      // Upstream resists Leech, an enchantment that drains health -- the one
      // thing a bat is already doing. The enchantments are not ported.
      skipped('Bat.resistances Leech')
      Bat.resistanceSet = new Set<Type>()
    }
    return Bat.resistanceSet
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Bat', Bat)
