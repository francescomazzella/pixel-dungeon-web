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

import { Signal } from '@/watabou/utils/Signal'
import { Utils } from './Utils'

/**
 * The in-game message log. `update` is what the on-screen log window listens to;
 * the prefixes are stripped and turned into colours when it renders them.
 */
export class GLog {
  private constructor() {}

  public static readonly TAG = 'GAME'

  public static readonly POSITIVE = '++ '
  public static readonly NEGATIVE = '-- '
  public static readonly WARNING = '** '
  public static readonly HIGHLIGHT = '@@ '

  public static update = new Signal<string>()

  public static i(text: string, ...args: unknown[]): void {
    if (args.length > 0) {
      text = Utils.format(text, ...args)
    }

    console.log(`${GLog.TAG}: ${text}`)
    GLog.update.dispatch(text)
  }

  public static p(text: string, ...args: unknown[]): void {
    GLog.i(GLog.POSITIVE + text, ...args)
  }

  public static n(text: string, ...args: unknown[]): void {
    GLog.i(GLog.NEGATIVE + text, ...args)
  }

  public static w(text: string, ...args: unknown[]): void {
    GLog.i(GLog.WARNING + text, ...args)
  }

  public static h(text: string, ...args: unknown[]): void {
    GLog.i(GLog.HIGHLIGHT + text, ...args)
  }
}
