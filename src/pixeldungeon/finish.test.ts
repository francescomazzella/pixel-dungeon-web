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

// The last stubs: the pick-up announcement, the second quickslot's save, and
// the two settings that act at once.

import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import '@/pixeldungeon/registry'
import { Game } from '@/watabou/noosa/Game'
import { Bundle } from '@/watabou/utils/Bundle'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { PixelDungeon } from '@/pixeldungeon/PixelDungeon'
import { Statistics } from '@/pixeldungeon/Statistics'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { Dewdrop } from '@/pixeldungeon/items/Dewdrop'
import type { Item } from '@/pixeldungeon/items/Item'
import { PotionOfStrength } from '@/pixeldungeon/items/potions/PotionOfStrength'
import { ScrollOfUpgrade } from '@/pixeldungeon/items/scrolls/ScrollOfUpgrade'
import { Level } from '@/pixeldungeon/levels/Level'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { TitleScene } from '@/pixeldungeon/scenes/TitleScene'
import { QuickSlot } from '@/pixeldungeon/ui/QuickSlot'
import { Toolbar } from '@/pixeldungeon/ui/Toolbar'
import { GLog } from '@/pixeldungeon/utils/GLog'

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

/** Puts the item under the hero and has him pick it up. */
function pickUp(hero: Hero, item: Item): void {
  Dungeon.level.drop(item, hero.pos)
  hero.handle(hero.pos)
}

beforeAll(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

describe('picking up', () => {
  it('announces a known potion of strength in the highlight colour, and other things plainly', () => {
    const hero = newGame()
    const p = vi.spyOn(GLog, 'p').mockImplementation(() => {})
    const i = vi.spyOn(GLog, 'i').mockImplementation(() => {})

    // The warrior knows strength from the start.
    pickUp(hero, new PotionOfStrength())
    expect(p).toHaveBeenCalledWith('You now have %s', 'Potion of Strength')

    p.mockClear()
    const scroll = new ScrollOfUpgrade()
    expect(scroll.isKnown()).toBe(false)
    pickUp(hero, scroll)
    expect(p).not.toHaveBeenCalled()
    expect(i.mock.calls.some((c) => c[0] === 'You now have %s')).toBe(true)
  })

  it('announces an unknown potion of strength plainly', () => {
    const hero = newGame()
    const potion = new PotionOfStrength()
    // The warrior knows strength from the start; take that knowledge away.
    vi.spyOn(potion, 'isKnown').mockReturnValue(false)
    const p = vi.spyOn(GLog, 'p').mockImplementation(() => {})
    pickUp(hero, potion)
    expect(p).not.toHaveBeenCalled()
  })

  it('says nothing for a dewdrop', () => {
    const hero = newGame()
    const p = vi.spyOn(GLog, 'p').mockImplementation(() => {})
    const i = vi.spyOn(GLog, 'i').mockImplementation(() => {})
    pickUp(hero, new Dewdrop())
    expect([...p.mock.calls, ...i.mock.calls].some((c) => c[0] === 'You now have %s')).toBe(false)
  })
})

describe('the second quickslot', () => {
  it('is saved only while it is shown', () => {
    const hero = newGame()
    const scroll = new ScrollOfUpgrade()
    scroll.collect(hero.belongings.backpack)
    QuickSlot.secondaryValue = ScrollOfUpgrade

    const shown = vi.spyOn(Toolbar, 'secondQuickslot').mockReturnValue(false)
    let bundle = new Bundle()
    QuickSlot.save(bundle)
    expect(bundle.contains('quickslot2')).toBe(false)
    bundle = new Bundle()
    QuickSlot.saveItem(bundle, ScrollOfUpgrade as never)
    expect(bundle.contains('quickslot2')).toBe(false)

    shown.mockReturnValue(true)
    bundle = new Bundle()
    QuickSlot.save(bundle)
    expect(bundle.contains('quickslot2')).toBe(true)
    bundle = new Bundle()
    QuickSlot.saveItem(bundle, ScrollOfUpgrade as never)
    expect(bundle.contains('quickslot2')).toBe(true)

    QuickSlot.secondaryValue = null
  })
})

describe('the settings', () => {
  it('scaling the UI up rebuilds from the title; brightness lights a game in progress', () => {
    const switchScene = vi.spyOn(Game, 'switchScene').mockImplementation(() => {})
    PixelDungeon.setScaleUp(PixelDungeon.scaleUp())
    expect(switchScene).toHaveBeenCalledWith(TitleScene)

    const brightness = vi.fn()
    GameScene.scene = { brightness } as unknown as GameScene
    PixelDungeon.setBrightness(true)
    expect(brightness).toHaveBeenCalledWith(true)
    GameScene.scene = null
    PixelDungeon.setBrightness(false)
  })
})
