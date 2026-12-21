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
import type { Type } from '@/java/lang'
import { Random } from '@/watabou/utils/Random'
import { Amok } from '@/pixeldungeon/actors/buffs/Amok'
import { Sleep } from '@/pixeldungeon/actors/buffs/Sleep'
import { Terror } from '@/pixeldungeon/actors/buffs/Terror'
import { late } from '@/pixeldungeon/late'
import { GolemSprite } from '@/pixeldungeon/sprites/GolemSprite'
import type { Char } from '../Char'
import { Mob } from './Mob'

/** Slow, heavy and unmoved by anything aimed at a mind it does not have. */
export class Golem extends Mob {
  constructor() {
    super()

    this.name = 'golem'
    this.spriteClass = GolemSprite

    this.HP = this.HT = 85
    this.defenseSkillBase = 18

    this.EXP = 12
    this.maxLvl = 22
  }

  public override damageRoll(): number {
    return Random.NormalIntRange(20, 40)
  }

  public override attackSkill(_target: Char): number {
    return 28
  }

  protected override attackDelay(): number {
    return 1.5
  }

  public override dr(): number {
    return 12
  }

  public override defenseVerb(): string {
    return 'blocked'
  }

  public override die(cause: unknown): void {
    // The imp comes through `late`: it imports this class to recognise it.
    late.Imp.Quest.process(this)
    super.die(cause)
  }

  public override description(): string {
    return (
      'The Dwarves tried to combine their knowledge of mechanisms with their newfound power of elemental binding. ' +
      'They used spirits of earth as the "soul" for the mechanical bodies of golems, which were believed to be ' +
      'most controllable of all. Despite this, the tiniest mistake in the ritual could cause an outbreak.'
    )
  }

  private static resistanceSet: Set<Type> | null = null

  public override resistances(): Set<Type> {
    if (Golem.resistanceSet === null) {
      Golem.resistanceSet = new Set<Type>([late.ScrollOfPsionicBlast])
    }
    return Golem.resistanceSet
  }

  private static immunitySet: Set<Type> | null = null

  /** No mind to madden, frighten or put to sleep. */
  public override immunities(): Set<Type> {
    if (Golem.immunitySet === null) {
      Golem.immunitySet = new Set<Type>([Amok, Sleep, Terror])
    }
    return Golem.immunitySet
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Golem', Golem)
