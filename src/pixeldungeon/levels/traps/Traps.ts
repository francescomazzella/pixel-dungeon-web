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

import { bindLate } from '@/pixeldungeon/late'
import { AlarmTrap } from './AlarmTrap'
import { FireTrap } from './FireTrap'
import { GrippingTrap } from './GrippingTrap'
import { LightningTrap } from './LightningTrap'
import { ParalyticTrap } from './ParalyticTrap'
import { PoisonTrap } from './PoisonTrap'
import { SummoningTrap } from './SummoningTrap'
import { ToxicTrap } from './ToxicTrap'

/**
 * The traps `Level.press` springs, gathered so that Level can reach them
 * through `late`.
 *
 * No upstream counterpart: upstream's Level names each trap class directly, but
 * three of them seed a Blob, which is an Actor — and Actor reaches Level
 * through Dungeon, so a direct import would run `class Blob extends Actor`
 * before Actor existed (PORTING.md, "A base class must not import its
 * subclass"). This is the same detour Level already makes for Bestiary.
 */
export class Traps {
  private constructor() {}

  public static readonly AlarmTrap = AlarmTrap
  public static readonly FireTrap = FireTrap
  public static readonly GrippingTrap = GrippingTrap
  public static readonly LightningTrap = LightningTrap
  public static readonly ParalyticTrap = ParalyticTrap
  public static readonly PoisonTrap = PoisonTrap
  public static readonly SummoningTrap = SummoningTrap
  public static readonly ToxicTrap = ToxicTrap
}

bindLate('Traps', Traps)
