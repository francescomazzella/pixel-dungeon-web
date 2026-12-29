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

import { skipped } from '@/java/notPorted'
import { Random } from '@/watabou/utils/Random'
import type { Char } from '@/pixeldungeon/actors/Char'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { late } from '@/pixeldungeon/late'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { EquipableItem } from './EquipableItem'
import { text } from '@/pixeldungeon/content/Strings'

/** Anything the hero can wield: melee weapons, missiles and the mage's knuckles. */
export abstract class KindOfWeapon extends EquipableItem {
  private static get TXT_EQUIP_CURSED(): string {
    return text('items.KindOfWeapon.TXT_EQUIP_CURSED')
  }

  protected static readonly TIME_TO_EQUIP = 1

  public override actions(hero: Hero): string[] {
    const actions = super.actions(hero)
    actions.push(this.isEquipped(hero) ? KindOfWeapon.AC_UNEQUIP : KindOfWeapon.AC_EQUIP)
    return actions
  }

  public override isEquipped(hero: Hero): boolean {
    return hero.belongings.weapon === this
  }

  public override doEquip(hero: Hero): boolean {
    this.detachAll(hero.belongings.backpack)

    const current = hero.belongings.weapon
    if (current === null || current.doUnequip(hero, true)) {
      hero.belongings.weapon = this
      this.activate(hero)

      late.QuickSlot.refresh()

      this.cursedKnown = true
      if (this.cursed) {
        KindOfWeapon.equipCursed(hero)
        GLog.n(KindOfWeapon.TXT_EQUIP_CURSED, this.getName())
      }

      hero.spendAndNext(KindOfWeapon.TIME_TO_EQUIP)
      return true
    } else {
      this.collect(hero.belongings.backpack)
      return false
    }
  }

  public override doUnequip(hero: Hero, collect: boolean, single = true): boolean {
    if (super.doUnequip(hero, collect, single)) {
      hero.belongings.weapon = null
      return true
    } else {
      return false
    }
  }

  public activate(_hero: Hero): void {}

  public abstract min(): number
  public abstract max(): number

  public damageRoll(_owner: Hero): number {
    return Random.NormalIntRange(this.min(), this.max())
  }

  public acuracyFactor(_hero: Hero): number {
    return 1
  }

  public speedFactor(_hero: Hero): number {
    return 1
  }

  public proc(_attacker: Char, _defender: Char, _damage: number): void {}
}
