/*
 * Pixel Dungeon Web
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

import { listFiles, readFile, writeFile } from '@/java/files'
import { Seed } from './Seed'

/** How a daily run went: the best of a day is kept. */
export interface DailyBest {
  score: number
  heroClass: string
  depth: number
  win: boolean
}

/**
 * The daily challenge: one seed a day, the same for everyone on that date,
 * and this browser's best on it.
 *
 * Web addition (PORTING.md, "Replays"). The day is the player's own date;
 * the seed is `Seed.parse('daily ' + day)`, so `?seed=daily 2026-12-30`
 * plays a past one (without counting toward its best).
 */
export class Daily {
  private constructor() {}

  public static readonly FILE = 'daily.json'

  /** The day of the run about to begin, between the choice and the descent. */
  private static pending: string | null = null

  /** `date`'s day, as the player's calendar has it: `2026-12-30`. */
  public static today(date = new Date()): string {
    const pad = (n: number): string => String(n).padStart(2, '0')
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  }

  public static seed(day: string): number {
    return Seed.parse('daily ' + day)!
  }

  /** The next new run is `day`'s challenge. */
  public static start(day: string): void {
    Daily.pending = day
    Seed.next = Daily.seed(day)
  }

  /** Back at the title: the next run is an ordinary one again. */
  public static cancel(): void {
    if (Daily.pending !== null) {
      Daily.pending = null
      Seed.next = null
    }
  }

  /** The day of the run that is beginning, if it is a daily one. Taken once. */
  public static take(): string | null {
    const day = Daily.pending
    Daily.pending = null
    return day
  }

  public static bests(): Record<string, DailyBest> {
    if (!listFiles().includes(Daily.FILE)) {
      return {}
    }
    try {
      return JSON.parse(readFile(Daily.FILE)) as Record<string, DailyBest>
    } catch {
      return {}
    }
  }

  public static best(day: string): DailyBest | null {
    return Daily.bests()[day] ?? null
  }

  /** A daily run ended: kept if it is the day's best. Returns whether it was. */
  public static record(day: string, run: DailyBest): boolean {
    const bests = Daily.bests()
    const old = bests[day]
    if (old !== undefined && old.score >= run.score) {
      return false
    }
    bests[day] = run
    writeFile(Daily.FILE, JSON.stringify(bests))
    return true
  }

  public static resetForTests(): void {
    Daily.pending = null
    Seed.next = null
  }
}
