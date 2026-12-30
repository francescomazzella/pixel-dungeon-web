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

import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { resetFilesForTests } from '@/java/files'
import { Daily } from './Daily'
import { Seed } from './Seed'

beforeEach(() => {
  resetFilesForTests()
  Daily.resetForTests()
  Seed.custom = null
})

afterEach(() => {
  Daily.resetForTests()
  Seed.custom = null
  resetFilesForTests()
})

const run = (score: number) => ({ score, heroClass: 'MAGE', depth: 4, win: false })

describe('Daily', () => {
  it("names the day by the player's calendar, and gives each day its own seed", () => {
    expect(Daily.today(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
    expect(Daily.seed('2026-12-30')).toBe(Daily.seed('2026-12-30'))
    expect(Daily.seed('2026-12-30')).not.toBe(Daily.seed('2026-12-31'))
    expect(Daily.seed('2026-12-30')).toBe(Seed.parse('daily 2026-12-30'))
  })

  it("starts the next new run only on the day's seed, over a seed asked for", () => {
    Seed.custom = 12345
    Daily.start('2026-12-30')
    expect(Seed.forNewRun()).toBe(Daily.seed('2026-12-30'))
    expect(Seed.forNewRun()).toBe(12345)
    expect(Daily.take()).toBe('2026-12-30')
    expect(Daily.take()).toBeNull()
  })

  it('lets a challenge chosen but not begun go', () => {
    Daily.start('2026-12-30')
    Daily.cancel()
    expect(Daily.take()).toBeNull()
    expect(Seed.forNewRun()).not.toBe(Daily.seed('2026-12-30'))
  })

  it("keeps each day's best, and only a better run replaces it", () => {
    expect(Daily.best('2026-12-30')).toBeNull()
    expect(Daily.record('2026-12-30', run(300))).toBe(true)
    expect(Daily.record('2026-12-30', run(200))).toBe(false)
    expect(Daily.record('2026-12-30', run(300))).toBe(false)
    expect(Daily.record('2026-12-31', run(50))).toBe(true)
    expect(Daily.best('2026-12-30')!.score).toBe(300)
    expect(Daily.record('2026-12-30', run(301))).toBe(true)
    expect(Daily.best('2026-12-30')!.score).toBe(301)
    expect(Daily.best('2026-12-31')!.score).toBe(50)
  })
})
