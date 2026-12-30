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

// The example mods in examples/mods, held to the mod API. A file of its
// own: a code mod's classes stay registered for the page's life, so they
// must not meet the stand-ins in codeMods.test.ts.

import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import '@/pixeldungeon/registry'
import { resetFilesForTests } from '@/java/files'
import type { Mob } from '@/pixeldungeon/actors/mobs/Mob'
import { Generator } from '@/pixeldungeon/items/Generator'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Level } from '@/pixeldungeon/levels/Level'
import type { Room } from '@/pixeldungeon/levels/Room'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { Seed } from '@/pixeldungeon/Seed'
import { StartScene } from '@/pixeldungeon/scenes/StartScene'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { PotionOfHealing } from '@/pixeldungeon/items/potions/PotionOfHealing'
import { Content } from './Content'
import { type CodeModule, Mods } from './Mods'

const realLoader = Mods.loadModule
const realImage = Mods.gameImage

/** A seeded run down to `depth`. */
function run(seed: number, depth: number): Level[] {
  Seed.custom = seed
  StartScene.curClass = 'WARRIOR'
  Dungeon.visible = []
  Generator.reset()
  Dungeon.init()
  const floors: Level[] = []
  for (let d = 1; d <= depth; d++) {
    const level = Dungeon.newLevel()
    Dungeon.switchLevel(level, level.entrance)
    floors.push(level)
  }
  Seed.custom = null
  return floors
}

beforeEach(() => {
  resetFilesForTests()
})

afterEach(() => {
  Mods.loadModule = realLoader
  Content.reset()
  Generator.reset()
  Mods.resetForTests()
})

describe('the example mods (examples/mods)', () => {
  it('wisps.js installs and adds its wisp', async () => {
    const path = '../../../examples/mods/wisps.js'
    Mods.loadModule = async () => (await import(/* @vite-ignore */ path)) as CodeModule
    await Mods.installCode('/* examples/mods/wisps.js */')
    await Mods.applyInstalled()
    const wisp = new (Content.mobClass<new () => Mob>('wisps:Wisp'))()
    expect(wisp.name).toBe('wisp')
    const ht = wisp.HT
    wisp.damage(1, wisp)
    expect(wisp.HT).toBe(ht + 2)
  })

  it('ponds.js installs, and levels roll its pond', async () => {
    const path = '../../../examples/mods/ponds.js'
    Mods.loadModule = async () => (await import(/* @vite-ignore */ path)) as CodeModule
    await Mods.installCode('/* examples/mods/ponds.js */')
    await Mods.applyInstalled()
    expect(Content.levels().specials).toContain('ponds:Pond')
    let ponds = 0
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      for (const level of run(seed, 4)) {
        for (const r of (level as unknown as { rooms: Set<Room> }).rooms) {
          if (r.type === 'ponds:Pond') {
            ponds++
            expect(level.map[r.left + 1 + (r.top + 1) * Level.WIDTH]).toBe(Terrain.WATER)
          }
        }
      }
    }
    expect(ponds).toBeGreaterThan(0)
  })

  it('early-goo.json installs and moves Goo to depth 3', async () => {
    const { readFileSync } = await import('node:fs')
    Mods.install(readFileSync('examples/mods/early-goo.json', 'utf8'))
    await Mods.applyInstalled()
    const floors = run(11, 5)
    expect(floors.map((l) => Content.idOf(l))).toEqual([
      'levels.SewerLevel',
      'levels.SewerLevel',
      'levels.SewerBossLevel',
      'levels.SewerLevel',
      'levels.SewerLevel',
    ])
    expect([...floors[2]!.mobs].map((m) => m.constructor.name)).toContain('Goo')
    expect([...floors[4]!.mobs].map((m) => m.constructor.name)).not.toContain('Goo')
    expect(Dungeon.bossLevelAt(5)).toBe(false)
  })

  it('knight.json installs and adds its class', async () => {
    const { readFileSync } = await import('node:fs')
    Mods.gameImage = (name) => name === 'warrior.png'
    Mods.install(readFileSync('examples/mods/knight.json', 'utf8'))
    await Mods.applyInstalled()
    Mods.gameImage = realImage
    expect(HeroClasses.all()).toContain('knight:Knight')
    const hero = new Hero()
    Dungeon.hero = hero
    HeroClasses.initHero('knight:Knight', hero)
    expect(hero.STR).toBe(11)
    expect(hero.HT).toBe(25)
    expect(Content.idOf(hero.belongings.weapon!)).toBe('items.weapon.melee.Quarterstaff')
    expect(new PotionOfHealing().isKnown()).toBe(true)
    Dungeon.hero = null
  })

  it('tough-gnolls.json installs and toughens the gnolls', async () => {
    const { readFileSync } = await import('node:fs')
    Mods.install(readFileSync('examples/mods/tough-gnolls.json', 'utf8'))
    await Mods.applyInstalled()
    const gnoll = new (Content.mobClass<new () => Mob>('Gnoll'))()
    expect(gnoll.HT).toBe(24)
  })
})
