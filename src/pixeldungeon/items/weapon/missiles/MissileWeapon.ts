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

import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Char } from '@/pixeldungeon/actors/Char'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { Bag } from '@/pixeldungeon/items/bags/Bag'
import { EquipableItem } from '@/pixeldungeon/items/EquipableItem'
import type { Item } from '@/pixeldungeon/items/Item'
import { Weapon } from '@/pixeldungeon/items/weapon/Weapon'
import { bindLate } from '@/pixeldungeon/late'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { WndOptions } from '@/pixeldungeon/windows/WndOptions'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_MISSILES = (): string => text('items.weapon.missiles.MissileWeapon.TXT_MISSILES')
const TXT_YES = (): string => text('items.weapon.missiles.MissileWeapon.TXT_YES')
const TXT_NO = (): string => text('items.weapon.missiles.MissileWeapon.TXT_NO')
const TXT_R_U_SURE = (): string => text('items.weapon.missiles.MissileWeapon.TXT_R_U_SURE')

/**
 * A weapon meant for throwing: thrown by default, stacked, and spent one at a
 * time when it hits. Only a huntress or a rogue may hold one as a melee
 * weapon -- and is asked to be sure.
 */
export abstract class MissileWeapon extends Weapon {
  constructor() {
    super()

    this.stackable = true
    this.levelKnown = true
    this.defaultAction = MissileWeapon.AC_THROW
  }
  /** Damage from the entry (content/items.ts): least, then most. */
  public min(): number {
    return this.def?.damage?.[0] ?? 0
  }

  public max(): number {
    return this.def?.damage?.[1] ?? 0
  }

  public override actions(hero: Hero): string[] {
    const actions = super.actions(hero)
    if (hero.heroClass !== 'HUNTRESS' && hero.heroClass !== 'ROGUE') {
      return actions.filter((a) => a !== EquipableItem.AC_EQUIP && a !== EquipableItem.AC_UNEQUIP)
    }
    return actions
  }

  /** Landing on someone is an attack; landing on nobody is a drop. */
  protected override onThrow(cell: number): void {
    const user = MissileWeapon.curUser as Hero
    const enemy = Actor.findChar(cell)
    if (enemy === null || enemy === user) {
      super.onThrow(cell)
    } else if (!user.shoot(enemy, this)) {
      this.miss(cell)
    }
  }

  protected miss(cell: number): void {
    super.onThrow(cell)
  }

  /**
   * A hit spends one of the stack. Thrown, the shot's own copy is already out
   * of the pack; held in melee, one is taken off what is held.
   */
  public override proc(attacker: Char, defender: Char, damage: number): void {
    super.proc(attacker, defender, damage)

    const hero = attacker as Hero
    if (hero.rangedWeapon === null && this.stackable) {
      if (this.quantity === 1) {
        this.doUnequip(hero, false, false)
      } else {
        // Upstream passes null: with more than one left, detach never
        // touches the container.
        this.detach(null as unknown as Bag)
      }
    }
  }

  /** Holding a missile as a melee weapon is allowed, after a warning. */
  public override doEquip(hero: Hero): boolean {
    const weapon = this
    GameScene.show(
      new (class extends WndOptions {
        protected override onSelect(index: number): void {
          if (index === 0) {
            weapon.equipAnyway(hero)
          }
        }
      })(TXT_MISSILES(), TXT_R_U_SURE(), TXT_YES(), TXT_NO()),
    )
    return false
  }

  /** Upstream `MissileWeapon.super.doEquip( hero )`, from inside the window. */
  private equipAnyway(hero: Hero): boolean {
    return super.doEquip(hero)
  }

  /** A missile is never generated with a level, so random() leaves it be. */
  public override random(): Item {
    return this
  }

  public override isUpgradable(): boolean {
    return false
  }

  public override isIdentified(): boolean {
    return true
  }

  public override info(): string {
    const hero = Dungeon.hero as Hero
    let info = this.desc()

    const min = this.min()
    const max = this.max()
    // Java's integer division.
    info += `\n\nAverage damage of this weapon equals to ${min + Math.trunc((max - min) / 2)} points per hit. `

    if (hero.belongings.backpack.items.includes(this)) {
      if (this.STR > hero.getSTR()) {
        info +=
          'Because of your inadequate strength the accuracy and speed ' +
          `of your attack with this ${this.name} is decreased.`
      }
      if (this.STR < hero.getSTR()) {
        info +=
          'Because of your excess strength the damage ' +
          `of your attack with this ${this.name} is increased.`
      }
    }

    if (this.isEquipped(hero)) {
      info += `\n\nYou hold the ${this.name} at the ready.`
    }

    return info
  }
}

bindLate('MissileWeapon', MissileWeapon)
