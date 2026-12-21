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

import { registerClass } from '@/java/registry'
import type { Type } from '@/java/lang'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Blob } from '@/pixeldungeon/actors/blobs/Blob'
import { ParalyticGas } from '@/pixeldungeon/actors/blobs/ParalyticGas'
import { Paralysis } from '@/pixeldungeon/actors/buffs/Paralysis'
import { RatSkull } from '@/pixeldungeon/items/quest/RatSkull'
import { bindLate } from '@/pixeldungeon/late'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { FetidRatSprite } from '@/pixeldungeon/sprites/FetidRatSprite'
import type { Char } from '../Char'
import { Mob } from './Mob'

/**
 * The sad ghost's killer. Hitting it vents paralytic gas, and it leaves its
 * skull behind as proof.
 */
export class FetidRat extends Mob {
  constructor() {
    super()

    this.name = 'fetid rat'
    this.spriteClass = FetidRatSprite

    this.HP = this.HT = 15
    this.defenseSkillBase = 5

    this.EXP = 3
    this.maxLvl = 5

    this.state = this.WANDERING
  }

  public override damageRoll(): number {
    return Random.NormalIntRange(2, 6)
  }

  public override attackSkill(_target: Char): number {
    return 12
  }

  public override dr(): number {
    return 2
  }

  public override defenseVerb(): string {
    return 'evaded'
  }

  public override defenseProc(enemy: Char, damage: number): number {
    GameScene.addBlob(Blob.seed(this.pos, 20, ParalyticGas))
    return super.defenseProc(enemy, damage)
  }

  public override die(cause: unknown): void {
    super.die(cause)
    Dungeon.level.drop(new RatSkull(), this.pos).sprite?.drop()
  }

  public override description(): string {
    return 'This marsupial rat is much larger than a regular one. It is surrounded by a foul cloud.'
  }

  private static immunitySet: Set<Type> | null = null

  public override immunities(): Set<Type> {
    if (FetidRat.immunitySet === null) {
      FetidRat.immunitySet = new Set<Type>([Paralysis])
    }
    return FetidRat.immunitySet
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.FetidRat', FetidRat)
bindLate('FetidRat', FetidRat)
