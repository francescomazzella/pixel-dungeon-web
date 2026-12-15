/*
 * Pixel Dungeon
 * Copyright (C) 2012-2015 Oleg Dolya
 * Copyright (C) 2026 Pixel Dungeon Web contributors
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

import { Badges } from '@/pixeldungeon/Badges'
import type { Type } from '@/java/lang'
import { skipped } from '@/java/notPorted'
import { registerClass } from '@/java/registry'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Statistics } from '@/pixeldungeon/Statistics'
import { ToxicGas } from '@/pixeldungeon/actors/blobs/ToxicGas'
import { Burning } from '@/pixeldungeon/actors/buffs/Burning'
import { Frost } from '@/pixeldungeon/actors/buffs/Frost'
import { Paralysis } from '@/pixeldungeon/actors/buffs/Paralysis'
import { Roots } from '@/pixeldungeon/actors/buffs/Roots'
import { MysteryMeat } from '@/pixeldungeon/items/food/MysteryMeat'
import { Level } from '@/pixeldungeon/levels/Level'
import { PiranhaSprite } from '@/pixeldungeon/sprites/PiranhaSprite'
import type { Char } from '../Char'
import { Mob } from './Mob'

/** Bred to guard flooded vaults: fast, deadly, and helpless out of water. */
export class Piranha extends Mob {
  constructor() {
    super()

    this.name = 'giant piranha'
    this.spriteClass = PiranhaSprite

    this.baseSpeed = 2

    this.EXP = 0

    this.HP = this.HT = 10 + Dungeon.depth * 5
    this.defenseSkillBase = 10 + Dungeon.depth * 2
  }

  protected override act(): boolean {
    if (!Level.water[this.pos]) {
      this.die(null)
      return true
    } else {
      return super.act()
    }
  }

  public override damageRoll(): number {
    return Random.NormalIntRange(Dungeon.depth, 4 + Dungeon.depth * 2)
  }

  public override attackSkill(_target: Char): number {
    return 20 + Dungeon.depth * 2
  }

  public override dr(): number {
    return Dungeon.depth
  }

  public override die(cause: unknown): void {
    Dungeon.level.drop(new MysteryMeat(), this.pos).sprite?.drop()
    super.die(cause)

    Statistics.piranhasKilled++
    Badges.validatePiranhasKilled()
  }

  public override reset(): boolean {
    return true
  }

  /** Swims: its pathing is over water, not over what everything else walks on. */
  public override getCloser(target: number): boolean {
    if (this.rooted) {
      return false
    }

    const step = Dungeon.findPath(this, this.pos, target, Level.water, Level.fieldOfView)
    if (step !== -1) {
      this.move(step)
      return true
    } else {
      return false
    }
  }

  public override getFurther(target: number): boolean {
    const step = Dungeon.flee(this, this.pos, target, Level.water, Level.fieldOfView)
    if (step !== -1) {
      this.move(step)
      return true
    } else {
      return false
    }
  }

  public override description(): string {
    return (
      'These carnivorous fish are not natural inhabitants of underground pools. ' +
      'They were bred specifically to protect flooded treasure vaults.'
    )
  }

  private static readonly IMMUNITIES = new Set<Type>([Burning, Paralysis, ToxicGas, Roots, Frost])

  public override immunities(): Set<Type> {
    return Piranha.IMMUNITIES
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Piranha', Piranha)
