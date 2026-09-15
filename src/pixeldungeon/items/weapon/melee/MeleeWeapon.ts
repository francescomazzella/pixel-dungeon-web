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

import { toInt } from '@/java/lang'
import { skipped } from '@/java/notPorted'
import { Random } from '@/watabou/utils/Random'
import type { Item } from '@/pixeldungeon/items/Item'
import { Weapon } from '@/pixeldungeon/items/weapon/Weapon'
import { bindLate } from '@/pixeldungeon/late'

/** A weapon swung in melee; its damage comes from its tier. */
export class MeleeWeapon extends Weapon {
  private tier: number

  constructor(tier: number, acu: number, dly: number) {
    super()

    this.tier = tier

    this.ACU = acu
    this.DLY = dly

    this.STR = this.typicalSTR()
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

  public override info(): string {
    // Upstream writes a paragraph about tier, damage, speed and strength.
    skipped('MeleeWeapon.info (needs the item window)')
    return this.desc()
  }

  public override price(): number {
    let price = 20 * (1 << (this.tier - 1))
    if (this.isEnchanted()) {
      price = toInt(price * 1.5)
    }
    return this.considerState(price)
  }

  public override random(): Item {
    super.random()

    if (Random.Int(10 + this.getLevel()) === 0) {
      // Upstream enchants the weapon here; the roll still happens so the random
      // sequence matches, but the enchantments package is not ported.
      skipped('MeleeWeapon.random enchantment')
    }

    return this
  }
}

// ItemSlot checks for MeleeWeapon through `late`; see late.ts.
bindLate('MeleeWeapon', MeleeWeapon)
