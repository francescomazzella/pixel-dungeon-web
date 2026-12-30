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

// Levels as data: which level each depth is, the special rooms, the regions.

import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import '@/pixeldungeon/registry'
import { registerClass, typeForName } from '@/java/registry'
import { Bundle } from '@/watabou/utils/Bundle'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Goo } from '@/pixeldungeon/actors/mobs/Goo'
import { Generator } from '@/pixeldungeon/items/Generator'
import type { Level } from '@/pixeldungeon/levels/Level'
import { Room, type RoomType } from '@/pixeldungeon/levels/Room'
import { SewerLevel } from '@/pixeldungeon/levels/SewerLevel'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { Painter } from '@/pixeldungeon/levels/painters/Painter'
import { Seed } from '@/pixeldungeon/Seed'
import { StartScene } from '@/pixeldungeon/scenes/StartScene'
import { Content } from './Content'
import { makeApi } from './ModApi'
import { FORMAT, ModError, Mods, type ModDef } from './Mods'

/** A seeded run down to `depth`, each floor kept. */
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
  return floors
}

const roomsOf = (level: Level): Set<Room> => (level as unknown as { rooms: Set<Room> }).rooms

const mod = (more: Partial<ModDef>): ModDef => ({ format: FORMAT, id: 'lv', name: 'Levels', ...more })

const SECRET_TRAPS = new Map<number, string>([
  [Terrain.SECRET_TOXIC_TRAP, 'toxic'],
  [Terrain.SECRET_FIRE_TRAP, 'fire'],
  [Terrain.SECRET_PARALYTIC_TRAP, 'paralytic'],
  [Terrain.SECRET_POISON_TRAP, 'poison'],
  [Terrain.SECRET_ALARM_TRAP, 'alarm'],
  [Terrain.SECRET_LIGHTNING_TRAP, 'lightning'],
  [Terrain.SECRET_GRIPPING_TRAP, 'gripping'],
  [Terrain.SECRET_SUMMONING_TRAP, 'summoning'],
])

const gameImage = Mods.gameImage
// No textures load in tests: the game's own sheets stand for its images.
beforeEach(() => {
  Mods.gameImage = (name) => /^(tiles|water)[0-4]\.png$/.test(name)
})

afterEach(() => {
  Mods.gameImage = gameImage
  Seed.custom = null
  Content.reset()
  Mods.resetForTests()
})

describe('levels as data', () => {
  it('moves a boss: the floor, its locks and its spawn are data', async () => {
    await Mods.apply(
      mod({
        levels: {
          floors: {
            3: { level: 'levels.SewerBossLevel', boss: true },
            4: { level: 'levels.SewerLevel' },
            5: { level: 'levels.SewerLevel' },
          },
        },
        spawns: { depths: { 3: [[1, 'Goo']] } },
      }),
    )
    const floors = run(5, 5)
    expect(floors.map((l) => Content.idOf(l))).toEqual([
      'levels.SewerLevel',
      'levels.SewerLevel',
      'levels.SewerBossLevel',
      'levels.SewerLevel',
      'levels.SewerLevel',
    ])
    expect([...floors[2]!.mobs].some((m) => m instanceof Goo)).toBe(true)
    expect([1, 2, 3, 4, 5].map((d) => Dungeon.bossLevelAt(d))).toEqual([false, false, true, false, false])
    // Upstream's depth 4 has no weak floor, as a boss lies below; this one's boss is above.
    expect([...roomsOf(floors[1]!)].some((r) => r.type === 'WEAK_FLOOR')).toBe(false)
  })

  it("lets a region's traps, water and room sizes change", async () => {
    await Mods.apply(
      mod({
        levels: {
          regions: {
            'levels.SewerLevel': {
              traps: { toxic: 0, paralytic: 0, poison: 0, alarm: 0, lightning: 0, summoning: 0, fire: 0 },
              water: { fill: 0, smooth: 0 },
              rooms: [5, 6],
            },
          },
        },
      }),
    )
    const kinds = new Set<string>()
    let water = 0
    let widest = 0
    for (const seed of [1, 2, 3]) {
      for (const level of run(seed, 4).slice(1)) {
        for (const t of level.map) {
          const kind = SECRET_TRAPS.get(t)
          if (kind !== undefined) kinds.add(kind)
          if (t === Terrain.WATER) water++
        }
        for (const r of roomsOf(level)) widest = Math.max(widest, r.width(), r.height())
      }
    }
    // Burnt rooms (StandardPainter) hide fire traps of their own.
    expect([...kinds].filter((k) => k !== 'fire')).toEqual(['gripping'])
    expect(water).toBe(0)
    // Upstream's sewers have rooms up to 9 across (and corridors joining two).
    expect(widest).toBeLessThanOrEqual(6)
    // Another region keeps upstream's.
    expect(Content.region('levels.PrisonLevel').rooms).toEqual([7, 9])
  })

  it('paints a room type a code mod adds, and keeps it across a save', async () => {
    const api = makeApi('lv')
    api.registerRoom('lv:Pond', (level, room) => {
      Painter.fillRect(level, room, Terrain.WALL)
      Painter.fillInset(level, room, 1, Terrain.WATER)
      room.entrance().setType('REGULAR')
    })
    expect(() => api.registerRoom('other:Pond', () => {})).toThrow(/only name rooms "lv:/)
    await Mods.apply(mod({ levels: { specials: ['lv:Pond', 'GARDEN'] } }))

    let ponds = 0
    for (const seed of [1, 2, 3, 4]) {
      for (const level of run(seed, 4)) {
        for (const r of roomsOf(level)) {
          if (r.type === 'lv:Pond') {
            ponds++
            expect(level.map[r.center().x + r.center().y * 32]).toBe(Terrain.WATER)
          }
          expect(['ARMORY', 'LIBRARY', 'VAULT', 'CRYPT'].includes(r.type)).toBe(false)
        }
      }
    }
    expect(ponds).toBeGreaterThan(0)

    const b = new Bundle()
    Room.storeRoomsInBundle(b)
    Room.SPECIALS.length = 0
    Room.restoreRoomsFromBundle(Bundle.read(b.toString())!)
    expect([...Room.SPECIALS].sort()).toEqual(['GARDEN', 'lv:Pond'])

    // A save from before the mod: its order kept, the mod's room added at the back.
    Content.reset()
    Room.SPECIALS.splice(0, Room.SPECIALS.length, ...(Content.levels().specials as RoomType[]))
    Room.shuffleTypes()
    const before = [...Room.SPECIALS]
    const old = new Bundle()
    Room.storeRoomsInBundle(old)
    await Mods.apply(mod({ levels: { specials: [...before, 'lv:Pond'] } }))
    Room.restoreRoomsFromBundle(Bundle.read(old.toString())!)
    expect([...Room.SPECIALS]).toEqual([...before, 'lv:Pond'])
  })

  it("builds a code mod's own level class, and gives it the defaults", async () => {
    if (typeForName('lv:Bog') === undefined) {
      registerClass('lv:Bog', class Bog extends SewerLevel {})
    }
    await Mods.apply(
      mod({
        levels: {
          floors: { 2: { level: 'lv:Bog' } },
          regions: { 'lv:Bog': { tiles: 'tiles2.png', water: { fill: 0.9, smooth: 1 } } },
        },
      }),
    )
    const floors = run(7, 2)
    expect(Content.idOf(floors[1]!)).toBe('lv:Bog')
    expect(floors[1]!.tilesTex()).toBe('tiles2.png')
    // What it leaves out comes from the defaults, not from SewerLevel.
    expect(floors[1]!.waterTex()).toBe(null)
    expect(Content.region('lv:Bog').rooms).toEqual([7, 9])
    const water = floors[1]!.map.filter((t) => t === Terrain.WATER).length
    const upstream = floors[0]!.map.filter((t) => t === Terrain.WATER).length
    expect(water).toBeGreaterThan(upstream)
  })

  it('refuses levels that name what is not there', async () => {
    const bad = async (levels: unknown): Promise<string> => {
      try {
        Mods.check(mod({ levels: levels as ModDef['levels'] }))
        return 'accepted'
      } catch (e) {
        expect(e).toBeInstanceOf(ModError)
        return (e as Error).message
      }
    }
    expect(await bad({ floors: { 3: { level: 'items.Gold' } } })).toMatch(/"items.Gold" is not a level/)
    expect(await bad({ floors: { 3: { level: 'levels.Nowhere' } } })).toMatch(/there is no level/)
    expect(await bad({ floors: { 0: { level: 'levels.SewerLevel' } } })).toMatch(/not a depth/)
    expect(await bad({ specials: ['ENTRANCE'] })).toMatch(/placed by the level/)
    expect(await bad({ specials: ['POND'] })).toMatch(/there is no room "POND"/)
    expect(await bad({ specials: ['GARDEN', 'GARDEN'] })).toMatch(/twice/)
    expect(await bad({ specials: [] })).toMatch(/must list rooms/)
    expect(await bad({ regions: { 'levels.SewerLevel': { rooms: [3, 9] } } })).toMatch(/from 5 to 16/)
    expect(await bad({ regions: { 'levels.SewerLevel': { traps: { spikes: 1 } } } })).toMatch(/spikes/)
    expect(await bad({ regions: { 'levels.SewerLevel': { tiles: 'nope.png' } } })).toMatch(
      /no image "nope.png"/,
    )
    expect(await bad({ regions: { 'levels.SewerLevel': { water: { fill: 2, smooth: 1 } } } })).toMatch(/fill/)
    expect(await bad({ florrs: {} })).toMatch(/florrs/)
    expect(await bad({ floors: { 3: { level: 'levels.SewerLevel', boss: true } } })).toBe('accepted')
  })

  it('goes back to upstream on reset', async () => {
    await Mods.apply(mod({ levels: { floors: { 1: { level: 'levels.CavesLevel' } }, specials: ['GARDEN'] } }))
    Content.reset()
    expect(Content.levels().floors[1]?.level).toBe('levels.SewerLevel')
    expect(Content.levels().specials).toHaveLength(14)
  })
})
