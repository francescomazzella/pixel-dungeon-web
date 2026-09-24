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
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Statistics } from '@/pixeldungeon/Statistics'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Blob } from '@/pixeldungeon/actors/blobs/Blob'
import { ToxicGas } from '@/pixeldungeon/actors/blobs/ToxicGas'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { InterlevelScene } from '@/pixeldungeon/scenes/InterlevelScene'
import { Level } from './Level'

function newGame(): Hero {
  Actor.clear()
  Dungeon.depth = 0
  Statistics.deepestFloor = 0
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)
  const hero = new Hero()
  Dungeon.hero = hero
  HeroClasses.initHero('WARRIOR', hero)
  hero.live()

  const level = Dungeon.newLevel()
  Dungeon.switchLevel(level, level.entrance)
  return hero
}

beforeAll(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

beforeEach(() => {
  Dungeon.hero = null
})

describe('a saved level', () => {
  it('comes back with its map, items, creatures and gases', () => {
    newGame()
    const level = Dungeon.level
    Blob.seed(level.entrance, 500, ToxicGas)

    const map = [...level.map]
    const heaps = level.heaps
      .values()
      .map((heap) => `${heap.pos}:${heap.type}:${heap.items.map((item) => item.constructor.name).join(',')}`)
      .sort()
    const mobs = [...level.mobs].map((mob) => `${mob.constructor.name}@${mob.pos}:${mob.HP}`).sort()

    Dungeon.saveLevel()
    const loaded = Dungeon.loadLevel('WARRIOR')

    expect(loaded).not.toBe(level)
    expect(loaded.constructor).toBe(level.constructor)
    expect(loaded.map).toEqual(map)
    expect(loaded.entrance).toBe(level.entrance)
    expect(loaded.exit).toBe(level.exit)
    expect(
      loaded.heaps
        .values()
        .map(
          (heap) => `${heap.pos}:${heap.type}:${heap.items.map((item) => item.constructor.name).join(',')}`,
        )
        .sort(),
    ).toEqual(heaps)
    expect([...loaded.mobs].map((mob) => `${mob.constructor.name}@${mob.pos}:${mob.HP}`).sort()).toEqual(mobs)
    expect((loaded.blobs.get(ToxicGas) as ToxicGas).cur[level.entrance]).toBe(500)
  })

  it('is the one you find when you climb back up', () => {
    const hero = newGame()
    const first = Dungeon.level
    const firstMap = [...first.map]

    Dungeon.saveLevel()
    const second = Dungeon.newLevel()
    Dungeon.switchLevel(second, second.entrance)
    expect(Dungeon.depth).toBe(2)
    expect(Statistics.deepestFloor).toBe(2)

    Dungeon.saveLevel()
    Dungeon.depth--
    const back = Dungeon.loadLevel(hero.heroClass)
    Dungeon.switchLevel(back, back.exit)

    expect(Dungeon.depth).toBe(1)
    expect(back.map).toEqual(firstMap)
    expect(hero.pos).toBe(back.exit)
  })

  it('is what the stairs take the hero down to and back up from', () => {
    const hero = newGame()
    const first = Dungeon.level
    const firstMap = [...first.map]

    // The scene's own level changes, run without drawing the scene: these
    // are what its first update does.
    const scene = InterlevelScene.prototype as unknown as { descend(): void; ascend(): void }

    scene.descend.call(null)
    expect(Dungeon.depth).toBe(2)
    expect(hero.pos).toBe(Dungeon.level.entrance)
    const secondMap = [...Dungeon.level.map]

    scene.ascend.call(null)
    expect(Dungeon.depth).toBe(1)
    expect(Dungeon.level.map).toEqual(firstMap)
    expect(hero.pos).toBe(Dungeon.level.exit)

    // Going back down finds the same second floor, not a new one.
    scene.descend.call(null)
    expect(Dungeon.depth).toBe(2)
    expect(Dungeon.level.map).toEqual(secondMap)
  })
})
