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

import { late } from '@/pixeldungeon/late'
import { registerClass } from '@/java/registry'
import type { Type } from '@/java/lang'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Amok } from '@/pixeldungeon/actors/buffs/Amok'
import { Terror } from '@/pixeldungeon/actors/buffs/Terror'
import { Food } from '@/pixeldungeon/items/food/Food'
import { Knuckles } from '@/pixeldungeon/items/weapon/melee/Knuckles'
import { MonkSprite } from '@/pixeldungeon/sprites/MonkSprite'
import { GLog } from '@/pixeldungeon/utils/GLog'
import type { Char } from '../Char'
import { Mob } from './Mob'

const TXT_DISARM = '%s has knocked the %s from your hands!'

/** Fights bare-handed, twice as fast as most, and knocks weapons loose. */
export class Monk extends Mob {
  constructor() {
    super()

    this.name = 'dwarf monk'
    this.spriteClass = MonkSprite

    this.HP = this.HT = 70
    this.defenseSkillBase = 30

    this.EXP = 11
    this.maxLvl = 21

    this.loot = new Food()
    this.lootChance = 0.083
  }

  public override damageRoll(): number {
    return Random.NormalIntRange(12, 16)
  }

  public override attackSkill(_target: Char): number {
    return 30
  }

  protected override attackDelay(): number {
    return 0.5
  }

  public override dr(): number {
    return 2
  }

  public override defenseVerb(): string {
    return 'parried'
  }

  public override die(cause: unknown): void {
    // The imp comes through `late`: it imports this class to recognise it.
    late.Imp.Quest.process(this)
    super.die(cause)
  }

  public override attackProc(enemy: Char, damage: number): number {
    if (Random.Int(6) === 0 && enemy === Dungeon.hero) {
      const hero = Dungeon.hero
      const weapon = hero.belongings.weapon
      // Knuckles cannot be knocked away -- they are strapped on -- and a
      // cursed weapon will not leave the hand that holds it.
      if (weapon !== null && !(weapon instanceof Knuckles) && !weapon.cursed) {
        hero.belongings.weapon = null
        Dungeon.level.drop(weapon, hero.pos).sprite?.drop()
        GLog.w(TXT_DISARM, this.name, weapon.getName())
      }
    }
    return damage
  }

  public override description(): string {
    return (
      "These monks are fanatics, who devoted themselves to protecting their city's secrets from all aliens. " +
      "They don't use any armor or weapons, relying solely on the art of hand-to-hand combat."
    )
  }

  private static immunitySet: Set<Type> | null = null

  /** Fanatics: neither rage nor fear touches them at all. */
  public override immunities(): Set<Type> {
    if (Monk.immunitySet === null) {
      Monk.immunitySet = new Set<Type>([Amok, Terror])
    }
    return Monk.immunitySet
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Monk', Monk)
