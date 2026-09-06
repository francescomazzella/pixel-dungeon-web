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

import { format as javaFormat } from '@/java/lang'

export class Utils {
  private constructor() {}

  public static capitalize(str: string): string {
    return str.charAt(0).toUpperCase() + str.substring(1)
  }

  /** `String.format( Locale.ENGLISH, ... )` — see `@/java/lang` for the supported subset. */
  public static format(fmt: string, ...args: unknown[]): string {
    return javaFormat(fmt, ...args)
  }

  public static VOWELS = 'aoeiu'

  public static indefinite(noun: string): string {
    if (noun.length === 0) {
      return 'a'
    }
    return (Utils.VOWELS.indexOf(noun.charAt(0).toLowerCase()) !== -1 ? 'an ' : 'a ') + noun
  }
}
