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
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Cripple } from '@/pixeldungeon/actors/buffs/Cripple'
import { Light } from '@/pixeldungeon/actors/buffs/Light'
import { Poison } from '@/pixeldungeon/actors/buffs/Poison'
import { MysteryMeat } from '@/pixeldungeon/items/food/MysteryMeat'
import { PotionOfHealing } from '@/pixeldungeon/items/potions/PotionOfHealing'
import { Level } from '@/pixeldungeon/levels/Level'
import { Ballistica } from '@/pixeldungeon/mechanics/Ballistica'
import { ScorpioSprite } from '@/pixeldungeon/sprites/ScorpioSprite'
import type { Char } from '../Char'
import { Mob } from './Mob'

/**
 * Fires crippling spikes from a distance and backs away rather than closing:
 * while hunting it moves *further* from its target, not nearer.
 */
export class Scorpio extends Mob {
  constructor() {
    super()

    this.name = 'scorpio'
    this.spriteClass = ScorpioSprite

    this.HP = this.HT = 95
    this.defenseSkillBase = 24
    this.viewDistance = Light.DISTANCE

    this.EXP = 14
    this.maxLvl = 25

    this.loot = new PotionOfHealing()
    this.lootChance = 0.125
  }

  public override damageRoll(): number {
    return Random.NormalIntRange(20, 32)
  }

  public override attackSkill(_target: Char): number {
    return 36
  }

  public override dr(): number {
    return 16
  }

  /** It cannot strike what is next to it -- only what is further off. */
  public override canAttack(enemy: Char): boolean {
    return (
      !Level.adjacent(this.pos, enemy.pos) && Ballistica.cast(this.pos, enemy.pos, false, true) === enemy.pos
    )
  }

  public override attackProc(enemy: Char, damage: number): number {
    if (Random.Int(2) === 0) {
      Buff.prolong(enemy, Cripple, Cripple.DURATION)
    }
    return damage
  }

  public override getCloser(target: number): boolean {
    if (this.state === this.HUNTING) {
      return this.enemySeen && this.getFurther(target)
    }
    return super.getCloser(target)
  }

  protected override dropLoot(): void {
    if (Random.Int(8) === 0) {
      Dungeon.level.drop(new PotionOfHealing(), this.pos).sprite?.drop()
    } else if (Random.Int(6) === 0) {
      Dungeon.level.drop(new MysteryMeat(), this.pos).sprite?.drop()
    }
  }

  public override description(): string {
    return (
      'These huge arachnid-like demonic creatures avoid close combat by all means, ' +
      'firing crippling serrated spikes from long distances.'
    )
  }

  private static resistanceSet: Set<Type> | null = null

  public override resistances(): Set<Type> {
    if (Scorpio.resistanceSet === null) {
      // Upstream also lists the Leech enchantment, which is not ported.
      skipped('Scorpio.resistances Leech enchantment (needs the enchantments)')
      Scorpio.resistanceSet = new Set<Type>([Poison])
    }
    return Scorpio.resistanceSet
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Scorpio', Scorpio)
