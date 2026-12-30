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
import { Speck } from '@/pixeldungeon/effects/Speck'
import { PotionOfHealing } from '@/pixeldungeon/items/potions/PotionOfHealing'
import type { Char } from '../Char'
import { Mob } from './Mob'
import { text } from '@/pixeldungeon/content/Strings'

/** Drinks what it takes off you: every hit that lands heals it by as much. */
export class Bat extends Mob {
  constructor() {
    super()
    this.useDef('Bat')
    this.loot = new PotionOfHealing()
    this.lootChance = 0.125
  }

  public override defenseVerb(): string {
    return text('actors.mobs.Bat.defenseVerb')
  }

  public override attackProc(_enemy: Char, damage: number): number {
    const reg = Math.min(damage, this.HT - this.HP)

    if (reg > 0) {
      this.HP += reg
      this.sprite?.emitter()?.burst(Speck.factory(Speck.HEALING), 1)
    }

    return damage
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Bat', Bat)
