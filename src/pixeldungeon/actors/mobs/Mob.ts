/*
 * Pixel Dungeon
 * Copyright (C) 2012-2015 Oleg Dolya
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

import { notPorted } from '@/java/notPorted'
import { Char } from '../Char'

/**
 * PARTIAL PORT — vertical slice.
 *
 * Enough of a mob for the level to hold a set of them and for the scheduler to
 * see them. The AI states, pathing and combat are not ported.
 */
export class Mob extends Char {
  public enemy: Char | null = null
  public enemySeen = false

  protected override act(): boolean {
    notPorted('Mob.act (AI states)')
  }
}
