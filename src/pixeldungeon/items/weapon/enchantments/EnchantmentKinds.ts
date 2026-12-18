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

import type { NoArgType } from '@/java/lang'
import { bindLate } from '@/pixeldungeon/late'
import type { Enchantment } from '../Weapon'
import { Death } from './Death'
import { Fire } from './Fire'
import { Horror } from './Horror'
import { Instability } from './Instability'
import { Leech } from './Leech'
import { Luck } from './Luck'
import { Paralysis } from './Paralysis'
import { Poison } from './Poison'
import { Shock } from './Shock'
import { Slow } from './Slow'
import { Tempering } from './Tempering'

/**
 * The eleven enchantments and their weights.
 *
 * No upstream counterpart: upstream keeps both arrays inside
 * `Weapon.Enchantment` itself. They live here for the same reason
 * `ScrollKinds` and `WandKinds` do -- a base class cannot import its own
 * subclasses without a cycle.
 */
export class EnchantmentKinds {
  private constructor() {}

  public static all(): NoArgType<Enchantment>[] {
    return [Fire, Poison, Death, Paralysis, Leech, Slow, Shock, Instability, Horror, Luck, Tempering]
  }

  public static chances(): number[] {
    return [10, 10, 1, 2, 1, 2, 6, 3, 2, 2, 3]
  }
}

// Weapon reads the kind list through `late`; see late.ts.
bindLate('EnchantmentKinds', EnchantmentKinds)
