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

import { notPorted, skipped } from '@/java/notPorted'
import type { Hero } from './actors/hero/Hero'
import type { Level } from './levels/Level'

/**
 * PARTIAL PORT — vertical slice.
 *
 * The global game state: which floor we are on, its level, and the hero.
 * Saving/loading, depth transitions and the win/lose paths are not ported.
 */
export class Dungeon {
  private constructor() {}

  public static hero: Hero | null = null
  public static level: Level = null as unknown as Level

  public static depth = 0
  public static gold = 0

  public static challenges = 0

  /** Cells the hero can currently see; sized with the level. */
  public static visible: boolean[] = []

  public static isChallenged(mask: number): boolean {
    return (Dungeon.challenges & mask) !== 0
  }

  public static fail(desc: string): void {
    skipped(`Dungeon.fail: ${desc}`)
  }

  public static win(desc: string): void {
    skipped(`Dungeon.win: ${desc}`)
  }

  public static switchLevel(level: Level, pos: number): void {
    notPorted('Dungeon.switchLevel')
  }

  public static saveAll(): void {
    notPorted('Dungeon.saveAll')
  }

  public static loadLevel(): Level {
    notPorted('Dungeon.loadLevel')
  }
}
