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
import { Paralysis } from '@/pixeldungeon/actors/buffs/Paralysis'
import type { Item } from '@/pixeldungeon/items/Item'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { MissileWeapon } from './MissileWeapon'

/** Barely hurts, but paralyses whatever it strikes. */
export class CurareDart extends MissileWeapon {
  public static readonly DURATION = 3

  constructor(number = 1) {
    super()

    this.name = 'curare dart'
    this.image = ItemSpriteSheet.CURARE_DART

    this.STR = 14

    this.quantity = number
  }

  public override min(): number {
    return 1
  }

  public override max(): number {
    return 3
  }

  public override proc(attacker: Char, defender: Char, damage: number): void {
    Buff.prolong(defender, Paralysis, CurareDart.DURATION)
    super.proc(attacker, defender, damage)
  }

  public override desc(): string {
    return (
      "These little evil darts don't do much damage but they can paralyze " +
      'the target leaving it helpless and motionless for some time.'
    )
  }

  /** 2 to 4: upstream's two-argument Random.Int excludes its top. */
  public override random(): Item {
    this.quantity = Random.IntBetween(2, 5)
    return this
  }

  public override price(): number {
    return 12 * this.quantity
  }
}

registerClass('com.watabou.pixeldungeon.items.weapon.missiles.CurareDart', CurareDart)
