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
import { Blob } from '@/pixeldungeon/actors/blobs/Blob'
import { Web } from '@/pixeldungeon/actors/blobs/Web'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Poison } from '@/pixeldungeon/actors/buffs/Poison'
import { Terror } from '@/pixeldungeon/actors/buffs/Terror'
import { MysteryMeat } from '@/pixeldungeon/items/food/MysteryMeat'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { SpinnerSprite } from '@/pixeldungeon/sprites/SpinnerSprite'
import type { Char } from '../Char'
import { Fleeing, Mob } from './Mob'

/**
 * Bites, poisons, then runs -- laying web behind it as it goes -- and comes
 * back once the poison has worn off.
 */
export class Spinner extends Mob {
  constructor() {
    super()

    this.name = 'cave spinner'
    this.spriteClass = SpinnerSprite

    this.HP = this.HT = 50
    this.defenseSkillBase = 14

    this.EXP = 9
    this.maxLvl = 16

    this.loot = new MysteryMeat()
    this.lootChance = 0.125

    this.FLEEING = new SpinnerFleeing(this)
  }

  public override damageRoll(): number {
    return Random.NormalIntRange(12, 16)
  }

  public override attackSkill(_target: Char): number {
    return 20
  }

  public override dr(): number {
    return 6
  }

  public override act(): boolean {
    const result = super.act()

    // It only runs while the poison is doing its work for it.
    if (this.state === this.FLEEING && this.buff(Terror) === null) {
      if (this.enemy !== null && this.enemySeen && this.enemy.buff(Poison) === null) {
        this.state = this.HUNTING
      }
    }

    return result
  }

  public override attackProc(enemy: Char, damage: number): number {
    if (Random.Int(2) === 0) {
      Buff.affect(enemy, Poison)?.set(Random.IntBetween(7, 9) * Poison.durationFactor(enemy))
      this.state = this.FLEEING
    }
    return damage
  }

  public override move(step: number): void {
    if (this.state === this.FLEEING) {
      GameScene.addBlob(Blob.seed(this.pos, Random.IntBetween(5, 7), Web))
    }
    super.move(step)
  }

  public override description(): string {
    return (
      'These greenish furry cave spiders try to avoid direct combat, preferring to wait in the distance ' +
      "while their victim, entangled in the spinner's excreted cobweb, slowly dies from their poisonous bite."
    )
  }

  private static resistanceSet: Set<Type> | null = null

  public override resistances(): Set<Type> {
    if (Spinner.resistanceSet === null) {
      Spinner.resistanceSet = new Set<Type>([Poison])
    }
    return Spinner.resistanceSet
  }
}

/** Cornered, it turns and fights -- unless it is running from fear rather than tactics. */
class SpinnerFleeing extends Fleeing {
  protected override nowhereToRun(): void {
    if (this.mob.buff(Terror) === null) {
      this.mob.state = this.mob.HUNTING
    } else {
      super.nowhereToRun()
    }
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Spinner', Spinner)
