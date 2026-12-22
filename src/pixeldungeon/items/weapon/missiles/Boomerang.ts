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
import { bindLate } from '@/pixeldungeon/late'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { Item } from '@/pixeldungeon/items/Item'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { MissileSprite } from '@/pixeldungeon/sprites/MissileSprite'
import { MissileWeapon } from './MissileWeapon'

/**
 * The huntress's boomerang. Unlike the other missiles it does not stack, it
 * can be upgraded, and hit or miss it flies back to the thrower -- into the
 * hand that threw it, if that hand was holding it.
 */
export class Boomerang extends MissileWeapon {
  private throwEquiped = false

  constructor() {
    super()

    this.name = 'boomerang'
    this.image = ItemSpriteSheet.BOOMERANG

    this.STR = 10

    this.stackable = false
  }

  public override min(): number {
    return this.isBroken() ? 1 : 1 + this.getLevel()
  }

  public override max(): number {
    return this.isBroken() ? 4 : 4 + 2 * this.getLevel()
  }

  public override isUpgradable(): boolean {
    return true
  }

  public override upgrade(): Item {
    return this.upgradeEnchanting(false)
  }

  public override upgradeEnchanting(enchant: boolean): Item {
    super.upgradeEnchanting(enchant)

    this.updateQuickslot()
    return this
  }

  public override maxDurability(lvl: number = this.getLevel()): number {
    return 8 * (lvl < 16 ? 16 - lvl : 1)
  }

  public override proc(attacker: Char, defender: Char, damage: number): void {
    super.proc(attacker, defender, damage)
    if (attacker instanceof Hero && attacker.rangedWeapon === this) {
      this.circleBack(defender.pos, attacker)
    }
  }

  protected override miss(cell: number): void {
    this.circleBack(cell, Boomerang.curUser as Hero)
  }

  private circleBack(from: number, owner: Hero): void {
    const user = Boomerang.curUser as Hero

    const sprite = user.sprite?.parent?.recycle(MissileSprite) as MissileSprite | null | undefined
    sprite?.reset(from, user.pos, Boomerang.curItem, null)

    if (this.throwEquiped) {
      owner.belongings.weapon = this
      owner.spend(-Boomerang.TIME_TO_EQUIP)
    } else if (!this.collect(user.belongings.backpack)) {
      Dungeon.level.drop(this, owner.pos).sprite?.drop()
    }
  }

  public override cast(user: Hero, dst: number): void {
    this.throwEquiped = this.isEquipped(user)
    super.cast(user, dst)
  }

  public override desc(): string {
    return 'Thrown to the enemy this flat curved wooden missile will return to the hands of its thrower.'
  }
}

registerClass('com.watabou.pixeldungeon.items.weapon.missiles.Boomerang', Boomerang)
bindLate('Boomerang', Boomerang)
