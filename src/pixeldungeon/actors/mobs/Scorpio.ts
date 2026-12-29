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
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Cripple } from '@/pixeldungeon/actors/buffs/Cripple'
import { Light } from '@/pixeldungeon/actors/buffs/Light'
import { MysteryMeat } from '@/pixeldungeon/items/food/MysteryMeat'
import { PotionOfHealing } from '@/pixeldungeon/items/potions/PotionOfHealing'
import { Level } from '@/pixeldungeon/levels/Level'
import { Ballistica } from '@/pixeldungeon/mechanics/Ballistica'
import type { Char } from '../Char'
import { Mob } from './Mob'

/**
 * Fires crippling spikes from a distance and backs away rather than closing:
 * while hunting it moves *further* from its target, not nearer.
 */
export class Scorpio extends Mob {
  constructor() {
    super()
    this.useDef('Scorpio')
    this.viewDistance = Light.DISTANCE

    this.loot = new PotionOfHealing()
    this.lootChance = 0.125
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
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Scorpio', Scorpio)
