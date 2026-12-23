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

// Leaving the dungeon: the walk out with the Amulet, and the class window's text.

import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import '@/pixeldungeon/registry'

// Windows cannot be built headlessly; this one records the text it was given.
vi.mock('@/pixeldungeon/windows/WndMessage', async () => {
  const { bindLate } = await import('@/pixeldungeon/late')
  class WndMessage {
    constructor(public text: string) {}
  }
  bindLate('WndMessage', WndMessage as never)
  return { WndMessage }
})
import { Game } from '@/watabou/noosa/Game'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Statistics } from '@/pixeldungeon/Statistics'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { Amulet } from '@/pixeldungeon/items/Amulet'
import { Level } from '@/pixeldungeon/levels/Level'
import { GameScene } from './GameScene'
import { SurfaceScene } from './SurfaceScene'

function newGame(): Hero {
  Actor.clear()
  Dungeon.depth = 0
  Statistics.deepestFloor = 0
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)
  const hero = new Hero()
  Dungeon.hero = hero
  HeroClasses.initHero('WARRIOR', hero)
  const level = Dungeon.newLevel()
  Dungeon.switchLevel(level, level.entrance)
  Actor.occupyCell(hero)
  return hero
}

beforeAll(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

describe('the way out', () => {
  it('with the Amulet, the hero wins and walks out under the sky', () => {
    const hero = newGame()
    new Amulet().collect(hero.belongings.backpack)
    const win = vi.spyOn(Dungeon, 'win').mockImplementation(() => {})
    const del = vi.spyOn(Dungeon, 'deleteGame').mockImplementation(() => {})
    const switchScene = vi.spyOn(Game, 'switchScene').mockImplementation(() => {})

    hero.handle(Dungeon.level.entrance)

    expect(win).toHaveBeenCalled()
    expect(del).toHaveBeenCalledWith('WARRIOR', true)
    expect(switchScene).toHaveBeenCalledWith(SurfaceScene)
  })

  it('without it, the way up is barred', () => {
    const hero = newGame()
    const show = vi.spyOn(GameScene, 'show').mockImplementation(() => {})
    const switchScene = vi.spyOn(Game, 'switchScene').mockImplementation(() => {})

    hero.handle(Dungeon.level.entrance)

    expect((show.mock.calls[0][0] as unknown as { text: string }).text).toBe(
      'One does not simply leave Pixel Dungeon.',
    )
    expect(switchScene).not.toHaveBeenCalled()
  })
})

describe('the class window', () => {
  it('lists each class its own perks, as upstream words them', () => {
    expect(HeroClasses.perks('WARRIOR')[0]).toBe('Warriors start with 11 points of Strength.')
    expect(HeroClasses.perks('MAGE')).toHaveLength(5)
    expect(HeroClasses.perks('ROGUE')).toHaveLength(6)
    expect(HeroClasses.perks('HUNTRESS')[4]).toBe(
      'Huntresses sense neighbouring monsters even if they are hidden behind obstacles.',
    )
  })
})
