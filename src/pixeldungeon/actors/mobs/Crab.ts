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
import { MysteryMeat } from '@/pixeldungeon/items/food/MysteryMeat'
import { registerClass } from '@/java/registry'
import { Random } from '@/watabou/utils/Random'
import { CrabSprite } from '@/pixeldungeon/sprites/CrabSprite'
import type { Char } from '../Char'
import { Mob } from './Mob'

export class Crab extends Mob {
  constructor() {
    super()

    this.name = 'sewer crab'
    this.spriteClass = CrabSprite

    this.HP = this.HT = 15
    this.defenseSkillBase = 5
    this.baseSpeed = 2

    this.EXP = 3
    this.maxLvl = 9

    this.loot = new MysteryMeat()
    this.lootChance = 0.167
  }

  public override damageRoll(): number {
    return Random.NormalIntRange(3, 6)
  }

  public override attackSkill(target: Char): number {
    return 12
  }

  public override dr(): number {
    return 4
  }

  public override defenseVerb(): string {
    return 'parried'
  }

  public override die(cause: unknown): void {
    // The Ghost comes through `late`: the npcs import Mob, which imports these.
    late.Ghost.Quest.processSewersKill(this.pos)
    super.die(cause)
  }

  public override description(): string {
    return (
      'These huge crabs are at the top of the food chain in the sewers. ' +
      'They are extremely fast and their thick exoskeleton can withstand ' +
      'heavy blows.'
    )
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Crab', Crab)
