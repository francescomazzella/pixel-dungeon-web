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

import { idiv } from '@/java/lang'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Poison } from '@/pixeldungeon/actors/buffs/Poison'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { PoisonParticle } from '@/pixeldungeon/effects/particles/PoisonParticle'

/** 0xbb66ee */
export class PoisonTrap {
  private constructor() {}

  public static trigger(pos: number, ch: Char | null): void {
    if (ch !== null) {
      Buff.affect(ch, Poison)?.set(Poison.durationFactor(ch) * (4 + idiv(Dungeon.depth, 2)))
    }

    CellEmitter.center(pos)?.burst(PoisonParticle.SPLASH, 3)
  }
}
