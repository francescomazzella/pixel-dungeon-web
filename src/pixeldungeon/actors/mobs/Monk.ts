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
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Food } from '@/pixeldungeon/items/food/Food'
import { Knuckles } from '@/pixeldungeon/items/weapon/melee/Knuckles'
import { GLog } from '@/pixeldungeon/utils/GLog'
import type { Char } from '../Char'
import { Mob } from './Mob'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_DISARM = (): string => text('actors.mobs.Monk.TXT_DISARM')

/** Fights bare-handed, twice as fast as most, and knocks weapons loose. */
export class Monk extends Mob {
  constructor() {
    super()
    this.useDef('Monk')
    this.loot = new Food()
    this.lootChance = 0.083
  }

  public override defenseVerb(): string {
    return text('actors.mobs.Monk.defenseVerb')
  }

  public override die(cause: unknown): void {
    // The imp comes through `late`: it imports this class to recognise it.
    late.Imp.Quest.process(this)
    super.die(cause)
  }

  public override attackProc(enemy: Char, damage: number): number {
    if (Random.Int(6) === 0 && enemy === Dungeon.hero) {
      const hero = Dungeon.hero
      const weapon = hero.belongings.weapon
      // Knuckles cannot be knocked away -- they are strapped on -- and a
      // cursed weapon will not leave the hand that holds it.
      if (weapon !== null && !(weapon instanceof Knuckles) && !weapon.cursed) {
        hero.belongings.weapon = null
        Dungeon.level.drop(weapon, hero.pos).sprite?.drop()
        GLog.w(TXT_DISARM(), this.name, weapon.getName())
      }
    }
    return damage
  }

  /** Fanatics: neither rage nor fear touches them at all. */
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Monk', Monk)
