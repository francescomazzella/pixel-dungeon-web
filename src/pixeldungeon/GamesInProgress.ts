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

import type { HeroClass } from './actors/hero/HeroClass'
import { Dungeon } from './Dungeon'

/** Upstream `GamesInProgress.Info`. */
export class Info {
  public depth = 0
  public level = 0
  public challenges = false
}

/** What the start screen shows about each class's unfinished run, cached. */
export class GamesInProgress {
  private constructor() {}

  /** Upstream's HashMap: a key mapped to null means "known: no game". */
  private static state = new Map<HeroClass, Info | null>()

  public static check(cl: HeroClass): Info | null {
    if (GamesInProgress.state.has(cl)) {
      return GamesInProgress.state.get(cl) ?? null
    }

    let info: Info | null
    try {
      const bundle = Dungeon.gameBundle(Dungeon.gameFile(cl))
      info = new Info()
      Dungeon.preview(info, bundle)
    } catch {
      info = null
    }

    GamesInProgress.state.set(cl, info)
    return info
  }

  public static set(cl: HeroClass, depth: number, level: number, challenges: boolean): void {
    const info = new Info()
    info.depth = depth
    info.level = level
    info.challenges = challenges
    GamesInProgress.state.set(cl, info)
  }

  public static setUnknown(cl: HeroClass): void {
    GamesInProgress.state.delete(cl)
  }

  public static delete(cl: HeroClass): void {
    GamesInProgress.state.set(cl, null)
  }
}
