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
import { Random } from '@/watabou/utils/Random'
import { GnollSprite } from '@/pixeldungeon/sprites/GnollSprite'
import type { Char } from '../Char'
import { Gold } from '@/pixeldungeon/items/Gold'
import { Mob } from './Mob'

export class Gnoll extends Mob {
  constructor() {
    super()

    this.name = 'gnoll scout'
    this.spriteClass = GnollSprite

    this.HP = this.HT = 12
    this.defenseSkillBase = 4

    this.EXP = 2
    this.maxLvl = 8

    this.loot = Gold
    this.lootChance = 0.5
  }

  public override damageRoll(): number {
    return Random.NormalIntRange(2, 5)
  }

  public override attackSkill(target: Char): number {
    return 11
  }

  public override dr(): number {
    return 2
  }

  public override die(cause: unknown): void {
    // The Ghost comes through `late`: the npcs import Mob, which imports these.
    late.Ghost.Quest.processSewersKill(this.pos)
    super.die(cause)
  }

  public override description(): string {
    return (
      'Gnolls are hyena-like humanoids. They dwell in sewers and dungeons, venturing up to raid the surface from time to time. ' +
      'Gnoll scouts are regular members of their pack, they are not as strong as brutes and not as intelligent as shamans.'
    )
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Gnoll', Gnoll)
