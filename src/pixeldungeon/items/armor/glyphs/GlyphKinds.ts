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
import type { Glyph } from '../Armor'
import { Affection } from './Affection'
import { AntiEntropy } from './AntiEntropy'
import { AutoRepair } from './AutoRepair'
import { Bounce } from './Bounce'
import { Displacement } from './Displacement'
import { Entanglement } from './Entanglement'
import { Metabolism } from './Metabolism'
import { Multiplicity } from './Multiplicity'
import { Potential } from './Potential'
import { Stench } from './Stench'
import { Viscosity } from './Viscosity'

/**
 * The eleven glyphs. Unlike the enchantments, they are all equally likely.
 *
 * No upstream counterpart: upstream keeps both arrays inside `Armor.Glyph`.
 * They live here for the same reason `EnchantmentKinds` does -- a base class
 * cannot import its own subclasses without a cycle.
 */
export class GlyphKinds {
  private constructor() {}

  public static all(): NoArgType<Glyph>[] {
    return [
      Bounce,
      Affection,
      AntiEntropy,
      Multiplicity,
      Potential,
      Metabolism,
      Stench,
      Viscosity,
      Displacement,
      Entanglement,
      AutoRepair,
    ]
  }

  public static chances(): number[] {
    return [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
  }
}

// Armor reads the kind list through `late`; see late.ts.
bindLate('GlyphKinds', GlyphKinds)
