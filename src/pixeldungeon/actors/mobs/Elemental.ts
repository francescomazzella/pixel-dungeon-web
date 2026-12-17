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
import { idiv } from '@/java/lang'
import type { Type } from '@/java/lang'
import { Random } from '@/watabou/utils/Random'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Burning } from '@/pixeldungeon/actors/buffs/Burning'
import { Frost } from '@/pixeldungeon/actors/buffs/Frost'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { PotionOfLiquidFlame } from '@/pixeldungeon/items/potions/PotionOfLiquidFlame'
import { late } from '@/pixeldungeon/late'
import { ElementalSprite } from '@/pixeldungeon/sprites/ElementalSprite'
import type { Char } from '../Char'
import { Mob } from './Mob'

/** Fire feeds it and frost tears it apart. */
export class Elemental extends Mob {
  constructor() {
    super()

    this.name = 'fire elemental'
    this.spriteClass = ElementalSprite

    this.HP = this.HT = 65
    this.defenseSkillBase = 20

    this.EXP = 10
    this.maxLvl = 20

    this.flying = true

    this.loot = new PotionOfLiquidFlame()
    this.lootChance = 0.1
  }

  public override damageRoll(): number {
    return Random.NormalIntRange(16, 20)
  }

  public override attackSkill(_target: Char): number {
    return 25
  }

  public override dr(): number {
    return 5
  }

  public override attackProc(enemy: Char, damage: number): number {
    if (Random.Int(2) === 0) {
      Buff.affect(enemy, Burning)?.reignite(enemy)
    }
    return damage
  }

  /**
   * Burning is not a buff on this one, it is a meal: it heals rather than
   * attaching. Frost does the opposite, and hurts before it attaches.
   */
  public override add(buff: Buff): void {
    if (buff instanceof Burning) {
      if (this.HP < this.HT) {
        this.HP++
        this.sprite?.emitter()?.burst(Speck.factory(Speck.HEALING), 1)
      }
      return
    }

    if (buff instanceof Frost) {
      this.damage(Random.NormalIntRange(1, idiv(this.HT * 2, 3)), buff)
    }

    super.add(buff)
  }

  public override description(): string {
    return (
      'Wandering fire elementals are a byproduct of summoning greater entities. ' +
      'They are too chaotic in their nature to be controlled by even the most powerful demonologist.'
    )
  }

  private static immunitySet: Set<Type> | null = null

  public override immunities(): Set<Type> {
    if (Elemental.immunitySet === null) {
      // Upstream also lists the Fire weapon enchantment, which is not ported.
      skipped('Elemental.immunities Fire enchantment (needs the enchantments)')
      Elemental.immunitySet = new Set<Type>([Burning, late.WandOfFirebolt, late.ScrollOfPsionicBlast])
    }
    return Elemental.immunitySet
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Elemental', Elemental)
