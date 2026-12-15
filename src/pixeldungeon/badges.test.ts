/*
 * Pixel Dungeon
 * Copyright (C) 2012-2015 Oleg Dolya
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

import { beforeEach, describe, expect, it } from 'vitest'
import '@/pixeldungeon/registry'
import { Bundle } from '@/watabou/utils/Bundle'
import { Badges, type Badge } from '@/pixeldungeon/Badges'
import { Rankings } from '@/pixeldungeon/Rankings'

/** Puts `badges` in the run-local set, the only public way in. */
function setLocal(...badges: Badge[]): void {
  const bundle = new Bundle()
  bundle.put('badges', badges)
  Badges.loadLocal(bundle)
}

/** Puts `badges` in the lifetime set; displayBadge is what earns one. */
function setGlobal(...badges: Badge[]): void {
  for (const badge of badges) {
    Badges.displayBadge(badge)
  }
}

/**
 * Badges.reset only clears the run's badges -- the lifetime set is meant to
 * outlive it -- so anything a test earns globally has to be given back.
 */
function forget(...badges: Badge[]): void {
  for (const badge of badges) {
    Badges.disown(badge)
  }
}

describe('the badge list a run shows', () => {
  beforeEach(() => {
    Badges.reset()
  })

  it('keeps only the best badge of a tier', () => {
    // Four tiers of the same achievement; only the highest earned one is shown.
    setLocal('MONSTERS_SLAIN_1', 'MONSTERS_SLAIN_2', 'MONSTERS_SLAIN_3')

    const shown = Badges.filtered(false)

    expect(shown).toContain('MONSTERS_SLAIN_3')
    expect(shown).not.toContain('MONSTERS_SLAIN_1')
    expect(shown).not.toContain('MONSTERS_SLAIN_2')
  })

  it('leaves a tier alone when only one of it was earned', () => {
    setLocal('GOLD_COLLECTED_2')
    expect(Badges.filtered(false)).toContain('GOLD_COLLECTED_2')
  })

  it('collapses the death badges into YASD once that is earned', () => {
    // YASD is a meta badge, so the collapse only shows in the lifetime list:
    // a single run's list never carries it in the first place.
    forget('DEATH_FROM_FIRE', 'DEATH_FROM_GAS', 'YASD')
    setGlobal('DEATH_FROM_FIRE', 'DEATH_FROM_GAS', 'YASD')

    const shown = Badges.filtered(true)

    expect(shown).toContain('YASD')
    expect(shown).not.toContain('DEATH_FROM_FIRE')
    expect(shown).not.toContain('DEATH_FROM_GAS')

    forget('DEATH_FROM_FIRE', 'DEATH_FROM_GAS', 'YASD')
  })

  it('keeps the separate death badges while YASD is not earned', () => {
    setLocal('DEATH_FROM_FIRE', 'DEATH_FROM_GAS')

    const shown = Badges.filtered(false)

    expect(shown).toContain('DEATH_FROM_FIRE')
    expect(shown).toContain('DEATH_FROM_GAS')
  })

  it('hides the meta badges from a run, and shows them in the lifetime list', () => {
    // A meta badge is one earned across runs; VICTORY_ALL_CLASSES is one.
    const meta = 'VICTORY_ALL_CLASSES'
    expect(Badges.meta(meta)).toBe(true)

    setLocal(meta)
    expect(Badges.filtered(false)).not.toContain(meta)

    setGlobal(meta)
    expect(Badges.filtered(true)).toContain(meta)
  })

  it('drops badges that have no picture to show', () => {
    // -1 means no sprite in the sheet; the lists skip those entirely.
    for (const badge of Badges.filtered(true)) {
      expect(Badges.image(badge)).not.toBe(-1)
    }
    for (const badge of Badges.filtered(false)) {
      expect(Badges.image(badge)).not.toBe(-1)
    }
  })
})

describe('the games-played badge', () => {
  beforeEach(() => {
    Badges.reset()
    forget('GAMES_PLAYED_1', 'GAMES_PLAYED_2', 'GAMES_PLAYED_3', 'GAMES_PLAYED_4')
    Rankings.totalNumber = 0
  })

  it('is not given before the tenth game', () => {
    Rankings.totalNumber = 9
    Badges.validateGamesPlayed()
    expect(Badges.isUnlocked('GAMES_PLAYED_1')).toBe(false)
  })

  it('steps up a tier at 10, 100, 500 and 2000 games', () => {
    const tiers: [number, Badge][] = [
      [10, 'GAMES_PLAYED_1'],
      [100, 'GAMES_PLAYED_2'],
      [500, 'GAMES_PLAYED_3'],
      [2000, 'GAMES_PLAYED_4'],
    ]

    for (const [total, badge] of tiers) {
      Rankings.totalNumber = total
      Badges.validateGamesPlayed()
      expect(Badges.isUnlocked(badge)).toBe(true)
    }
  })

  it('gives only the highest tier reached, not the ones below it', () => {
    Rankings.totalNumber = 500
    Badges.validateGamesPlayed()

    expect(Badges.isUnlocked('GAMES_PLAYED_3')).toBe(true)
    expect(Badges.isUnlocked('GAMES_PLAYED_1')).toBe(false)
    expect(Badges.isUnlocked('GAMES_PLAYED_2')).toBe(false)
  })
})
