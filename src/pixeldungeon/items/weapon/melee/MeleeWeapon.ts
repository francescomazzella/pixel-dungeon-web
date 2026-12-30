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

import { Utils } from '@/pixeldungeon/utils/Utils'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { toInt } from '@/java/lang'
import { Random } from '@/watabou/utils/Random'
import type { Item } from '@/pixeldungeon/items/Item'
import { Weapon } from '@/pixeldungeon/items/weapon/Weapon'
import { bindLate } from '@/pixeldungeon/late'
import type { ItemDef } from '@/pixeldungeon/content/types'
import { text } from '@/pixeldungeon/content/Strings'

/** A weapon swung in melee; its damage comes from its tier. */
export class MeleeWeapon extends Weapon {
  private tier: number

  constructor(tier = 1, acu = 1, dly = 1) {
    super()

    this.tier = tier

    this.ACU = acu
    this.DLY = dly

    this.STR = this.typicalSTR()
  }

  protected override applyDef(def: ItemDef): void {
    super.applyDef(def)
    if (def.tier !== undefined) this.tier = def.tier
    if (def.accuracy !== undefined) this.ACU = def.accuracy
    if (def.delay !== undefined) this.DLY = def.delay
    this.STR = def.strength ?? this.typicalSTR()
  }

  protected min0(): number {
    return this.tier
  }

  protected max0(): number {
    return toInt(((this.tier * this.tier - this.tier + 10) / this.ACU) * this.DLY)
  }

  public override min(): number {
    return this.isBroken() ? this.min0() : this.min0() + this.getLevel()
  }

  public override max(): number {
    return this.isBroken() ? this.max0() : this.max0() + this.getLevel() * this.tier
  }

  /** Upstream's `final upgrade()` forwards to `upgrade( false )`. */
  public override upgrade(): Item {
    return this.upgradeEnchanting(false)
  }

  public override upgradeEnchanting(enchant: boolean): Item {
    this.STR--
    return super.upgradeEnchanting(enchant)
  }

  public safeUpgrade(): Item {
    return this.upgradeEnchanting(this.isEnchanted())
  }

  public override degrade(): Item {
    this.STR++
    return super.degrade()
  }

  public typicalSTR(): number {
    return 8 + this.tier * 2
  }

  /**
   * The weapon described in full: its tier and damage, its speed and
   * accuracy, its balance and enchantment, and how the hero's strength suits
   * it. Upstream uses the raw `name` field here, not `name()`, so an
   * enchantment's prefix does not appear.
   */
  public override info(): string {
    const hero = Dungeon.hero as Hero
    const p = '\n\n'

    let info = this.desc()

    const lvl = this.visiblyUpgraded()
    const quality = lvl !== 0 ? (lvl > 0 ? (this.isBroken() ? 'broken' : 'upgraded') : 'degraded') : ''
    info += p
    info += `This ${this.name} is ${Utils.indefinite(quality)}`
    info += ` tier-${this.tier} melee weapon. `

    // Java's integer division in both averages.
    if (this.levelKnown) {
      const min = this.min()
      const max = this.max()
      info += `Its average damage is ${min + toInt((max - min) / 2)} points per hit. `
    } else {
      const min = this.min0()
      const max = this.max0()
      info +=
        `Its typical average damage is ${min + toInt((max - min) / 2)} points per hit ` +
        `and usually it requires ${this.typicalSTR()} points of strength. `
      if (this.typicalSTR() > hero.getSTR()) {
        info += text('items.weapon.melee.MeleeWeapon.info.part1')
      }
    }

    if (this.DLY !== 1) {
      info += `This is a rather ${this.DLY < 1 ? 'fast' : 'slow'}`
      if (this.ACU !== 1) {
        info += this.ACU > 1 === this.DLY < 1 ? ' and ' : ' but '
        info += this.ACU > 1 ? 'accurate' : 'inaccurate'
      }
      info += text('items.weapon.melee.MeleeWeapon.info.part2')
    } else if (this.ACU !== 1) {
      info += `This is a rather ${this.ACU > 1 ? 'accurate' : 'inaccurate'} weapon. `
    }

    switch (this.imbue) {
      case 'SPEED':
        info += text('items.weapon.melee.MeleeWeapon.info.part3')
        break
      case 'ACCURACY':
        info += text('items.weapon.melee.MeleeWeapon.info.part4')
        break
      case 'NONE':
    }

    if (this.enchantment !== null) {
      info += text('items.weapon.melee.MeleeWeapon.info.part5')
    }

    if (this.levelKnown && hero.belongings.backpack.items.includes(this)) {
      if (this.STR > hero.getSTR()) {
        info += p
        info +=
          'Because of your inadequate strength the accuracy and speed ' +
          `of your attack with this ${this.name} is decreased.`
      }
      if (this.STR < hero.getSTR()) {
        info += p
        info +=
          'Because of your excess strength the damage ' +
          `of your attack with this ${this.name} is increased.`
      }
    }

    if (this.isEquipped(hero)) {
      info += p
      info +=
        `You hold the ${this.name} at the ready` +
        (this.cursed ? ', and because it is cursed, you are powerless to let go.' : '.')
    } else if (this.cursedKnown && this.cursed) {
      info += p
      info += `You can feel a malevolent magic lurking within ${this.name}.`
    }

    return info
  }

  public override price(): number {
    const own = this.defPrice()
    if (own !== null) {
      return own
    }
    let price = 20 * (1 << (this.tier - 1))
    if (this.isEnchanted()) {
      price = toInt(price * 1.5)
    }
    return this.considerState(price)
  }

  public override random(): Item {
    super.random()

    if (Random.Int(10 + this.getLevel()) === 0) {
      this.enchant()
    }

    return this
  }
}

// ItemSlot checks for MeleeWeapon through `late`; see late.ts.
bindLate('MeleeWeapon', MeleeWeapon)
