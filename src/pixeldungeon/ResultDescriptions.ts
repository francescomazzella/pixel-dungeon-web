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

import { text } from '@/pixeldungeon/content/Strings'

/** Format strings for the cause-of-death line on the rankings screen. */
export class ResultDescriptions {
  private constructor() {}

  // Mobs
  public static get MOB(): string {
    return text('ResultDescriptions.MOB')
  }
  public static get BOSS(): string {
    return text('ResultDescriptions.BOSS')
  }

  // Items
  public static get WAND(): string {
    return text('ResultDescriptions.WAND')
  }
  public static get GLYPH(): string {
    return text('ResultDescriptions.GLYPH')
  }
  public static get BOMB(): string {
    return text('ResultDescriptions.BOMB')
  }

  // Dungeon features
  public static get TRAP(): string {
    return text('ResultDescriptions.TRAP')
  }

  // Debuffs & blobs
  public static get BURNING(): string {
    return text('ResultDescriptions.BURNING')
  }
  public static get HUNGER(): string {
    return text('ResultDescriptions.HUNGER')
  }
  public static get POISON(): string {
    return text('ResultDescriptions.POISON')
  }
  public static get GAS(): string {
    return text('ResultDescriptions.GAS')
  }
  public static get BLEEDING(): string {
    return text('ResultDescriptions.BLEEDING')
  }
  public static get OOZE(): string {
    return text('ResultDescriptions.OOZE')
  }
  public static get FALL(): string {
    return text('ResultDescriptions.FALL')
  }

  public static get WIN(): string {
    return text('ResultDescriptions.WIN')
  }
}
