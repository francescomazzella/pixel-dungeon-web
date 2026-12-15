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
import { Statistics } from '@/pixeldungeon/Statistics'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Gold } from '@/pixeldungeon/items/Gold'
import type { HeroClass } from '@/pixeldungeon/actors/hero/HeroClass'
import { StartScene } from '@/pixeldungeon/scenes/StartScene'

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

describe('earning badges in play', () => {
  beforeEach(() => {
    Badges.reset()
    Statistics.reset()
  })

  it('awards a tier only once it is reached, and only the highest', () => {
    forget('MONSTERS_SLAIN_1', 'MONSTERS_SLAIN_2', 'MONSTERS_SLAIN_3', 'MONSTERS_SLAIN_4')

    Statistics.enemiesSlain = 9
    Badges.validateMonstersSlain()
    expect(Badges.isUnlocked('MONSTERS_SLAIN_1')).toBe(false)

    Statistics.enemiesSlain = 10
    Badges.validateMonstersSlain()
    expect(Badges.isUnlocked('MONSTERS_SLAIN_1')).toBe(true)
    expect(Badges.isUnlocked('MONSTERS_SLAIN_2')).toBe(false)

    // Jumping straight past two thresholds takes both, but announces the top.
    Statistics.enemiesSlain = 150
    Badges.validateMonstersSlain()
    expect(Badges.isUnlocked('MONSTERS_SLAIN_3')).toBe(true)
    expect(Badges.filtered(false)).toContain('MONSTERS_SLAIN_3')
    expect(Badges.filtered(false)).not.toContain('MONSTERS_SLAIN_1')

    forget('MONSTERS_SLAIN_1', 'MONSTERS_SLAIN_2', 'MONSTERS_SLAIN_3', 'MONSTERS_SLAIN_4')
  })

  it('counts gold and food against their own thresholds', () => {
    forget('GOLD_COLLECTED_1', 'FOOD_EATEN_1')

    Statistics.goldCollected = 100
    Statistics.foodEaten = 10
    Badges.validateGoldCollected()
    Badges.validateFoodEaten()

    expect(Badges.isUnlocked('GOLD_COLLECTED_1')).toBe(true)
    expect(Badges.isUnlocked('FOOD_EATEN_1')).toBe(true)

    forget('GOLD_COLLECTED_1', 'FOOD_EATEN_1')
  })

  it('ignores an item whose level is not known yet', () => {
    forget('ITEM_LEVEL_1')

    const item = new Gold()
    item.upgrade()
    item.upgrade()
    item.upgrade()

    // A +3 item the hero cannot read the level of does not count...
    item.levelKnown = false
    Badges.validateItemLevelAquired(item)
    expect(Badges.isUnlocked('ITEM_LEVEL_1')).toBe(false)

    // ...and the same item does, once it does.
    item.levelKnown = true
    Badges.validateItemLevelAquired(item)
    expect(Badges.isUnlocked('ITEM_LEVEL_1')).toBe(true)

    forget('ITEM_LEVEL_1')
  })

  it('gives YASD only once all four bad ends have happened', () => {
    forget('DEATH_FROM_FIRE', 'DEATH_FROM_POISON', 'DEATH_FROM_GAS', 'DEATH_FROM_HUNGER', 'YASD')

    Badges.validateDeathFromFire()
    Badges.validateDeathFromPoison()
    Badges.validateDeathFromGas()
    expect(Badges.isUnlocked('YASD')).toBe(false)

    Badges.validateDeathFromHunger()
    expect(Badges.isUnlocked('YASD')).toBe(true)

    forget('DEATH_FROM_FIRE', 'DEATH_FROM_POISON', 'DEATH_FROM_GAS', 'DEATH_FROM_HUNGER', 'YASD')
  })

  it('does not count falling or a glyph towards YASD', () => {
    forget('DEATH_FROM_FALLING', 'DEATH_FROM_GLYPH', 'YASD')

    Badges.validateDeathFromFalling()
    Badges.validateDeathFromGlyph()

    expect(Badges.isUnlocked('DEATH_FROM_FALLING')).toBe(true)
    expect(Badges.isUnlocked('YASD')).toBe(false)

    forget('DEATH_FROM_FALLING', 'DEATH_FROM_GLYPH', 'YASD')
  })
})

describe('the boss badges', () => {
  const ALL = [
    'BOSS_SLAIN_1',
    'BOSS_SLAIN_2',
    'BOSS_SLAIN_3',
    'BOSS_SLAIN_4',
    'BOSS_SLAIN_1_WARRIOR',
    'BOSS_SLAIN_1_MAGE',
    'BOSS_SLAIN_1_ROGUE',
    'BOSS_SLAIN_1_HUNTRESS',
    'BOSS_SLAIN_1_ALL_CLASSES',
  ] as const

  beforeEach(() => {
    Badges.reset()
    forget(...ALL)
    Dungeon.hero = null
  })

  function heroOn(depth: number, cl: HeroClass): void {
    Dungeon.depth = depth
    StartScene.curClass = cl
    Dungeon.deleteGame(cl, true)
    Dungeon.visible = []
    Dungeon.init()
    Dungeon.depth = depth
  }

  it('maps each boss floor to its own badge, and ignores other floors', () => {
    heroOn(7, 'WARRIOR')
    Badges.validateBossSlain()
    expect(Badges.isUnlocked('BOSS_SLAIN_1')).toBe(false)

    heroOn(5, 'WARRIOR')
    Badges.validateBossSlain()
    expect(Badges.isUnlocked('BOSS_SLAIN_1')).toBe(true)

    forget(...ALL)
  })

  it('tracks the first boss per class, and crowns all four', () => {
    for (const cl of ['WARRIOR', 'MAGE', 'ROGUE'] as const) {
      heroOn(5, cl)
      Badges.validateBossSlain()
    }
    expect(Badges.isUnlocked('BOSS_SLAIN_1_ROGUE')).toBe(true)
    expect(Badges.isUnlocked('BOSS_SLAIN_1_ALL_CLASSES')).toBe(false)

    heroOn(5, 'HUNTRESS')
    Badges.validateBossSlain()
    expect(Badges.isUnlocked('BOSS_SLAIN_1_ALL_CLASSES')).toBe(true)

    forget(...ALL)
  })
})
