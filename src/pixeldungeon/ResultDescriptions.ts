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

/** Format strings for the cause-of-death line on the rankings screen. */
export class ResultDescriptions {
  private constructor() {}

  // Mobs
  public static readonly MOB = 'Killed by %s on level %d'
  public static readonly BOSS = 'Killed by the %s on level %d'

  // Items
  public static readonly WAND = 'Killed by your own %s on level %d'
  public static readonly GLYPH = 'Killed by the %s on level %d'
  public static readonly BOMB = 'Killed by an explosion of a bomb on level %d'

  // Dungeon features
  public static readonly TRAP = 'Killed by discharge of %s on level %d'

  // Debuffs & blobs
  public static readonly BURNING = 'Burned to death on level %d'
  public static readonly HUNGER = 'Starved to death on level %d'
  public static readonly POISON = 'Died from poison on level %d'
  public static readonly GAS = 'Died from toxic gas on level %d'
  public static readonly BLEEDING = 'Bled to death on level %d'
  public static readonly OOZE = 'Killed by a caustic ooze on level %d'
  public static readonly FALL = 'Fell to death on level %d'

  public static readonly WIN = 'Obtained the Amulet of Yendor'
}
