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

/** The optional handicaps, stored as a bitmask in `Dungeon.challenges`. */
export class Challenges {
  private constructor() {}

  public static readonly NO_FOOD = 1
  public static readonly NO_ARMOR = 2
  public static readonly NO_HEALING = 4
  public static readonly NO_HERBALISM = 8
  public static readonly SWARM_INTELLIGENCE = 16
  public static readonly DARKNESS = 32
  public static readonly NO_SCROLLS = 64

  public static readonly NAMES: readonly string[] = [
    'On diet',
    'Faith is my armor',
    'Pharmacophobia',
    'Barren land',
    'Swarm intelligence',
    'Into darkness',
    'Forbidden runes',
  ]

  public static readonly MASKS: readonly number[] = [
    Challenges.NO_FOOD,
    Challenges.NO_ARMOR,
    Challenges.NO_HEALING,
    Challenges.NO_HERBALISM,
    Challenges.SWARM_INTELLIGENCE,
    Challenges.DARKNESS,
    Challenges.NO_SCROLLS,
  ]
}
