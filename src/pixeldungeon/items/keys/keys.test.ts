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

import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import '@/pixeldungeon/registry'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { OpenChest, Unlock } from '@/pixeldungeon/actors/hero/HeroAction'
import { Gold } from '@/pixeldungeon/items/Gold'
import { Keyring } from '@/pixeldungeon/items/bags/Keyring'
import { Level } from '@/pixeldungeon/levels/Level'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { StartScene } from '@/pixeldungeon/scenes/StartScene'
import { GoldenKey } from './GoldenKey'
import { IronKey } from './IronKey'
import { SkeletonKey } from './SkeletonKey'

function newGame(): Hero {
  StartScene.curClass = 'WARRIOR'
  Dungeon.deleteGame('WARRIOR', true)
  Dungeon.init()
  const level = Dungeon.newLevel()
  Dungeon.switchLevel(level, level.entrance)
  return Dungeon.hero as Hero
}

/** A cell next to the hero, made into `terrain`. */
function besideHero(hero: Hero, terrain: number): number {
  const cell = hero.pos + 1
  Level.set(cell, terrain)
  return cell
}

/** Runs the hero's action through its operate animation, which a test has no sprite to play. */
function operate(hero: Hero, action: Unlock | OpenChest): void {
  hero.curAction = action
  hero.act()
  hero.onOperateComplete()
}

beforeAll(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

beforeEach(() => {
  Dungeon.hero = null
})

describe('keys', () => {
  it('go onto the key ring every hero starts with, and the iron ones are counted', () => {
    const hero = newGame()
    const ring = hero.belongings.getItem(Keyring)
    expect(ring).not.toBeNull()

    new IronKey().collect(hero.belongings.backpack)
    new IronKey().collect(hero.belongings.backpack)

    expect(ring?.items.map((item) => item.constructor.name)).toEqual(['IronKey', 'IronKey'])
    expect(hero.belongings.backpack.items.some((item) => item instanceof IronKey)).toBe(false)
    expect(IronKey.curDepthQuantity).toBe(2)
  })

  it('belong to the depth they were made on', () => {
    const hero = newGame()
    const key = new IronKey()
    expect(key.depth).toBe(1)
    expect(key.status()).toBe('1\u007F')
    expect(`${key}`).toBe('iron key from depth 1')

    key.depth = 2
    key.collect(hero.belongings.backpack)
    expect(hero.belongings.getKey(IronKey, 1)).toBeNull()
    expect(hero.belongings.getKey(IronKey, 2)).toBe(key)
    // The status pane recounts when it is built, as on arriving at a floor.
    hero.belongings.countIronKeys()
    expect(IronKey.curDepthQuantity).toBe(0)
  })

  it('an iron key opens a locked door and is used up', () => {
    const hero = newGame()
    const door = besideHero(hero, Terrain.LOCKED_DOOR)
    new IronKey().collect(hero.belongings.backpack)

    operate(hero, new Unlock(door))

    expect(Dungeon.level.map[door]).toBe(Terrain.DOOR)
    expect(hero.belongings.getKey(IronKey, 1)).toBeNull()
    expect(IronKey.curDepthQuantity).toBe(0)
  })

  it('a locked door stays shut without a key for this depth', () => {
    const hero = newGame()
    const door = besideHero(hero, Terrain.LOCKED_DOOR)
    const stale = new IronKey()
    stale.depth = 3
    stale.collect(hero.belongings.backpack)

    hero.curAction = new Unlock(door)
    hero.act()

    expect(Dungeon.level.map[door]).toBe(Terrain.LOCKED_DOOR)
    expect(hero.belongings.getKey(IronKey, 3)).toBe(stale)
  })

  it('a skeleton key opens the locked stairs down', () => {
    const hero = newGame()
    const exit = besideHero(hero, Terrain.LOCKED_EXIT)
    new SkeletonKey().collect(hero.belongings.backpack)

    operate(hero, new Unlock(exit))

    expect(Dungeon.level.map[exit]).toBe(Terrain.UNLOCKED_EXIT)
    expect(hero.belongings.getKey(SkeletonKey, 1)).toBeNull()
  })

  it('an iron key does not open the locked stairs', () => {
    const hero = newGame()
    const exit = besideHero(hero, Terrain.LOCKED_EXIT)
    new IronKey().collect(hero.belongings.backpack)

    hero.curAction = new Unlock(exit)
    hero.act()

    expect(Dungeon.level.map[exit]).toBe(Terrain.LOCKED_EXIT)
  })

  it('a golden key opens a locked chest', () => {
    const hero = newGame()
    const cell = besideHero(hero, Terrain.EMPTY)
    const heap = Dungeon.level.drop(new Gold(10), cell)
    heap.type = 'LOCKED_CHEST'

    // No key: the chest stays shut.
    hero.curAction = new OpenChest(cell)
    hero.act()
    expect(heap.type).toBe('LOCKED_CHEST')

    new GoldenKey().collect(hero.belongings.backpack)
    operate(hero, new OpenChest(cell))

    expect(heap.type).toBe('HEAP')
    expect(hero.belongings.getKey(GoldenKey, 1)).toBeNull()
  })

  it('stay on the key ring through a save', () => {
    const hero = newGame()
    new IronKey().collect(hero.belongings.backpack)
    new SkeletonKey().collect(hero.belongings.backpack)

    Dungeon.saveAll()
    Dungeon.loadGame('WARRIOR')

    const loaded = Dungeon.hero as Hero
    const ring = loaded.belongings.getItem(Keyring)
    expect(ring?.items.map((item) => item.constructor.name).sort()).toEqual(['IronKey', 'SkeletonKey'])
    expect(loaded.belongings.getKey(SkeletonKey, 1)?.depth).toBe(1)
  })
})
