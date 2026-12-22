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
import { Bleeding } from '@/pixeldungeon/actors/buffs/Bleeding'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import type { Item } from '@/pixeldungeon/items/Item'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { MissileWeapon } from './MissileWeapon'

/**
 * A throwing axe that leaves its target bleeding by as much as it struck for.
 * Upstream's class name keeps its spelling; its item name is "tomahawk".
 */
export class Tamahawk extends MissileWeapon {
  constructor(number = 1) {
    super()

    this.name = 'tomahawk'
    this.image = ItemSpriteSheet.TOMAHAWK

    this.STR = 17

    this.quantity = number
  }

  public override min(): number {
    return 4
  }

  public override max(): number {
    return 20
  }

  public override proc(attacker: Char, defender: Char, damage: number): void {
    super.proc(attacker, defender, damage)
    Buff.affect(defender, Bleeding)?.set(damage)
  }

  public override desc(): string {
    return (
      'This throwing axe is not that heavy, but it still ' +
      'requires significant strength to be used effectively.'
    )
  }

  /** 5 to 11: upstream's two-argument Random.Int excludes its top. */
  public override random(): Item {
    this.quantity = Random.IntBetween(5, 12)
    return this
  }

  public override price(): number {
    return 20 * this.quantity
  }
}

registerClass('com.watabou.pixeldungeon.items.weapon.missiles.Tamahawk', Tamahawk)
