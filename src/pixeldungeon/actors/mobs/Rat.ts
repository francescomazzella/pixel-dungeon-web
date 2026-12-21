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
import { RatSprite } from '@/pixeldungeon/sprites/RatSprite'
import type { Char } from '../Char'
import { Mob } from './Mob'

export class Rat extends Mob {
  constructor() {
    super()

    this.name = 'marsupial rat'
    this.spriteClass = RatSprite

    this.HP = this.HT = 8
    this.defenseSkillBase = 3

    this.maxLvl = 5
  }

  public override damageRoll(): number {
    return Random.NormalIntRange(1, 5)
  }

  public override attackSkill(target: Char): number {
    return 8
  }

  public override dr(): number {
    return 1
  }

  public override die(cause: unknown): void {
    // The Ghost comes through `late`: the npcs import Mob, which imports these.
    late.Ghost.Quest.processSewersKill(this.pos)

    super.die(cause)
  }

  public override description(): string {
    return (
      'Marsupial rats are aggressive, but rather weak denizens ' +
      'of the sewers. They can be dangerous only in big numbers.'
    )
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Rat', Rat)
