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
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Blob } from '@/pixeldungeon/actors/blobs/Blob'
import { Fire } from '@/pixeldungeon/actors/blobs/Fire'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Burning } from '@/pixeldungeon/actors/buffs/Burning'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { Item } from '@/pixeldungeon/items/Item'
import { Level } from '@/pixeldungeon/levels/Level'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { MissileWeapon } from './MissileWeapon'

/** Sets its target alight -- or, landing on something that burns, the floor. */
export class IncendiaryDart extends MissileWeapon {
  constructor(number = 1) {
    super()

    this.name = 'incendiary dart'
    this.image = ItemSpriteSheet.INCENDIARY_DART

    this.STR = 12

    this.quantity = number
  }

  public override min(): number {
    return 1
  }

  public override max(): number {
    return 2
  }

  /**
   * Missing everyone, it burns where it lands if that can burn -- and is used
   * up doing so. A miss on someone drops it there.
   */
  protected override onThrow(cell: number): void {
    const user = IncendiaryDart.curUser as Hero
    const enemy = Actor.findChar(cell)
    if (enemy === null || enemy === user) {
      if (Level.flamable[cell]) {
        GameScene.addBlob(Blob.seed(cell, 4, Fire))
      } else {
        super.onThrow(cell)
      }
    } else if (!user.shoot(enemy, this)) {
      Dungeon.level.drop(this, cell).sprite?.drop()
    }
  }

  public override proc(attacker: Char, defender: Char, damage: number): void {
    Buff.affect(defender, Burning)?.reignite(defender)
    super.proc(attacker, defender, damage)
  }

  public override desc(): string {
    return (
      'The spike on each of these darts is designed to pin it to its target ' +
      'while the unstable compounds strapped to its length burst into brilliant flames.'
    )
  }

  /** 3 to 5: upstream's two-argument Random.Int excludes its top. */
  public override random(): Item {
    this.quantity = Random.IntBetween(3, 6)
    return this
  }

  public override price(): number {
    return 10 * this.quantity
  }
}

registerClass('com.watabou.pixeldungeon.items.weapon.missiles.IncendiaryDart', IncendiaryDart)
