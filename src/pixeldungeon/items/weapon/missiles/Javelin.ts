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
import { Random } from '@/watabou/utils/Random'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Cripple } from '@/pixeldungeon/actors/buffs/Cripple'
import type { Item } from '@/pixeldungeon/items/Item'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { MissileWeapon } from './MissileWeapon'

/** Heavy, and cripples what it hits. */
export class Javelin extends MissileWeapon {
  constructor(number = 1) {
    super()

    this.name = 'javelin'
    this.image = ItemSpriteSheet.JAVELIN

    this.STR = 15

    this.quantity = number
  }

  public override min(): number {
    return 2
  }

  public override max(): number {
    return 15
  }

  public override proc(attacker: Char, defender: Char, damage: number): void {
    super.proc(attacker, defender, damage)
    Buff.prolong(defender, Cripple, Cripple.DURATION)
  }

  public override desc(): string {
    return (
      'This length of metal is weighted to keep the spike ' +
      'at its tip foremost as it sails through the air.'
    )
  }

  /** 5 to 14: upstream's two-argument Random.Int excludes its top. */
  public override random(): Item {
    this.quantity = Random.IntBetween(5, 15)
    return this
  }

  public override price(): number {
    return 15 * this.quantity
  }
}

registerClass('com.watabou.pixeldungeon.items.weapon.missiles.Javelin', Javelin)
