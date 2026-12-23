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

// Actor first, as in mobs.test.ts: it enters the Actor -> Dungeon -> Level
// cycle at Actor, the order the cycle is most fragile under.
import '@/pixeldungeon/registry'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Piranha } from '@/pixeldungeon/actors/mobs/Piranha'
import { Statue } from '@/pixeldungeon/actors/mobs/Statue'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Heap } from '@/pixeldungeon/items/Heap'
import { Armor } from '@/pixeldungeon/items/armor/Armor'
import { Gold } from '@/pixeldungeon/items/Gold'
import { GoldenKey } from '@/pixeldungeon/items/keys/GoldenKey'
import { IronKey } from '@/pixeldungeon/items/keys/IronKey'
import { PotionOfInvisibility } from '@/pixeldungeon/items/potions/PotionOfInvisibility'
import { PotionOfLevitation } from '@/pixeldungeon/items/potions/PotionOfLevitation'
import { PotionOfLiquidFlame } from '@/pixeldungeon/items/potions/PotionOfLiquidFlame'
import { Potion } from '@/pixeldungeon/items/potions/Potion'
import { Foliage } from '@/pixeldungeon/actors/blobs/Foliage'
import { SacrificialFire } from '@/pixeldungeon/actors/blobs/SacrificialFire'
import { Bomb } from '@/pixeldungeon/items/Bomb'
import { Honeypot } from '@/pixeldungeon/items/Honeypot'
import { Weapon } from '@/pixeldungeon/items/weapon/Weapon'
import { Sungrass } from '@/pixeldungeon/plants/Sungrass'
import { Alchemy } from '@/pixeldungeon/actors/blobs/Alchemy'
import { WaterOfAwareness } from '@/pixeldungeon/actors/blobs/WaterOfAwareness'
import { WaterOfHealth } from '@/pixeldungeon/actors/blobs/WaterOfHealth'
import { WaterOfTransmutation } from '@/pixeldungeon/actors/blobs/WaterOfTransmutation'
import type { WellWater } from '@/pixeldungeon/actors/blobs/WellWater'
import { Level } from './Level'
import { Room, type RoomType } from './Room'
import { SewerLevel } from './SewerLevel'
import { Terrain } from './Terrain'

/**
 * The special rooms. Each one is rolled onto a dead-end room and painted by its
 * own painter, so the only way to see one is to generate real levels.
 *
 * Two levers make that repeatable:
 *
 * - `Room.SPECIALS` narrowed to one type, so every special room on the level is
 *   that type (RegularLevel takes one off the list per room, so a level gets at
 *   most one).
 * - the painted room itself, read back off the level. Map-wide markers are not
 *   enough: StandardPainter also paints chasms, bookshelves and pedestals, so a
 *   test that only asks "does this level contain a chasm" passes on levels with
 *   no special room at all.
 */

const SPECIALS = [...Room.SPECIALS]

/** RegularLevel.rooms is protected; a white-box test needs the rooms it painted. */
function roomsOf(level: SewerLevel): Set<Room> {
  return (level as unknown as { rooms: Set<Room> }).rooms
}

function generate(depth: number): SewerLevel {
  Actor.clear()
  Dungeon.depth = depth
  Dungeon.gold = 0
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)
  Dungeon.hero = new Hero()

  // As Dungeon.newLevel does: clear, build, then make it current.
  Dungeon.level = null as unknown as Level
  const level = new SewerLevel()
  level.create()
  Dungeon.level = level

  return level
}

/**
 * Generates levels with `type` forced until one actually carries a room of that
 * type, and returns the level with that room. A dead-end room takes a special
 * with probability 1/2, so a handful of tries is plenty.
 */
function withRoom(type: RoomType, depth = 3, tries = 60): [SewerLevel, Room] {
  for (let i = 0; i < tries; i++) {
    Room.SPECIALS.length = 0
    Room.SPECIALS.push(type)

    const level = generate(depth)
    for (const room of roomsOf(level)) {
      if (room.type === type) {
        return [level, room]
      }
    }
  }
  throw new Error(`no ${type} room appeared in ${tries} levels`)
}

/** Every interior cell of the room — the floor inside its walls. */
function interior(room: Room): number[] {
  const cells: number[] = []
  for (let y = room.top + 1; y < room.bottom; y++) {
    for (let x = room.left + 1; x < room.right; x++) {
      cells.push(x + y * Level.WIDTH)
    }
  }
  return cells
}

function heapsIn(level: SewerLevel, room: Room): Heap[] {
  const all: Heap[] = []
  for (const cell of interior(room)) {
    const heap = level.heaps.get(cell)
    if (heap !== null) {
      all.push(heap)
    }
  }
  return all
}

function allHeaps(level: SewerLevel): Heap[] {
  const all: Heap[] = []
  for (let i = 0; i < Level.LENGTH; i++) {
    const heap = level.heaps.get(i)
    if (heap !== null) {
      all.push(heap)
    }
  }
  return all
}

function allItems(level: SewerLevel) {
  return allHeaps(level).flatMap((heap) => heap.items)
}

/** The cell the room's own door sits on. */
function doorCell(room: Room): number {
  const door = room.entrance()
  return door.x + door.y * Level.WIDTH
}

beforeAll(() => {
  // `skipped()` warns once per unported path; that is expected noise here.
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

afterEach(() => {
  // Room.SPECIALS is a mutable static that the save format persists.
  Room.SPECIALS.length = 0
  Room.SPECIALS.push(...SPECIALS)
  Dungeon.hero = null
})

describe('special rooms', () => {
  it('paints a real room for every ported special type', () => {
    const ported: RoomType[] = [
      'WEAK_FLOOR',
      'CRYPT',
      'POOL',
      'LIBRARY',
      'TREASURY',
      'TRAPS',
      'STORAGE',
      'STATUE',
      'VAULT',
      'MAGIC_WELL',
      'LABORATORY',
      'ARMORY',
      'GARDEN',
      'ALTAR',
    ]

    for (const type of ported) {
      const [, room] = withRoom(type)
      expect(room.type).toBe(type)
      // The painter ran: the room is no longer the wall slab it started as.
      expect(interior(room).every((cell) => Dungeon.level.map[cell] === Terrain.WALL)).toBe(false)
    }
  })

  it('generates a whole Sewers run with the full SPECIALS list', () => {
    for (let depth = 1; depth <= 4; depth++) {
      for (let i = 0; i < 20; i++) {
        const level = generate(depth)
        expect(level.map.length).toBe(Level.LENGTH)
        for (const tile of level.map) {
          expect(Number.isInteger(tile)).toBe(true)
          expect(Terrain.flags[tile]).toBeDefined()
        }
      }
    }
  })
})

describe('WeakFloorPainter', () => {
  it('opens the floor into a chasm with a solid tongue in from the door', () => {
    const [level, room] = withRoom('WEAK_FLOOR')
    const cells = interior(room)

    // Every interior cell is either chasm or the special floor drawn in from
    // the door -- nothing else. The chasm is checked through Level.pit rather
    // than against Terrain.CHASM, because Level.create's stitching pass rewrites
    // a chasm beside a wall or a floor into CHASM_WALL, CHASM_FLOOR or
    // CHASM_WATER, all of which still carry the PIT flag.
    for (const cell of cells) {
      expect(Level.pit[cell] || level.map[cell] === Terrain.EMPTY_SP).toBe(true)
    }
    expect(cells.some((cell) => Level.pit[cell])).toBe(true)
    expect(cells.some((cell) => level.map[cell] === Terrain.EMPTY_SP)).toBe(true)

    // The door is a plain one: the room is meant to be walked into.
    expect([Terrain.DOOR, Terrain.SECRET_DOOR]).toContain(level.map[doorCell(room)])
  })
})

describe('PitPainter', () => {
  it('follows a weak floor on the depth above, with the dead adventurer in it', () => {
    // The pit room is owed by the floor above: Level.create sets pitRoomNeeded
    // when the level it just left grew a weak floor.
    let found: [SewerLevel, Room] | null = null

    for (let i = 0; i < 60 && found === null; i++) {
      Room.SPECIALS.length = 0
      Room.SPECIALS.push('WEAK_FLOOR')
      const above = generate(2)
      const hadWeakFloor = [...roomsOf(above)].some((r) => r.type === 'WEAK_FLOOR')
      if (!hadWeakFloor) {
        continue
      }

      Room.SPECIALS.length = 0
      Room.SPECIALS.push('WEAK_FLOOR')
      const below = generate(3)
      for (const room of roomsOf(below)) {
        if (room.type === 'PIT') {
          found = [below, room]
          break
        }
      }
    }

    expect(found, 'no PIT room followed a WEAK_FLOOR room').not.toBeNull()
    const [level, room] = found!

    // A dry well, and the remains of whoever fell in.
    expect(interior(room).some((cell) => level.map[cell] === Terrain.EMPTY_WELL)).toBe(true)
    expect(level.map[doorCell(room)]).toBe(Terrain.LOCKED_DOOR)

    const skeletons = heapsIn(level, room).filter((heap) => heap.type === 'SKELETON')
    expect(skeletons.length).toBe(1)
    // He is locked in with the key to his own door.
    expect(skeletons[0].items.some((item) => item instanceof IronKey)).toBe(true)
    expect(skeletons[0].items.length).toBeGreaterThan(1)
  })
})

describe('TreasuryPainter', () => {
  it('fills the room with gold, locks the door and pays out the key', () => {
    const [level, room] = withRoom('TREASURY')

    const heaps = heapsIn(level, room)
    expect(heaps.length).toBeGreaterThanOrEqual(2)
    expect(heaps.every((heap) => heap.items.every((item) => item instanceof Gold))).toBe(true)
    // Either every pile is a chest (one of them a mimic) or none of them is.
    const chests = heaps.filter((heap) => heap.type === 'CHEST' || heap.type === 'MIMIC')
    expect(chests.length === 0 || chests.length === heaps.length).toBe(true)

    expect(level.map[doorCell(room)]).toBe(Terrain.LOCKED_DOOR)
    expect(allItems(level).some((item) => item instanceof IronKey)).toBe(true)

    // A statue watches the middle of the room.
    expect(interior(room).some((cell) => level.map[cell] === Terrain.STATUE)).toBe(true)
  })
})

describe('CryptPainter', () => {
  it('puts the best of four suits of armour in a tomb behind a locked door', () => {
    const [level, room] = withRoom('CRYPT')

    const tombs = heapsIn(level, room).filter((heap) => heap.type === 'TOMB')
    expect(tombs.length).toBe(1)
    expect(tombs[0].items.some((item) => item instanceof Armor)).toBe(true)

    expect(level.map[doorCell(room)]).toBe(Terrain.LOCKED_DOOR)
    // Two statues flank the tomb.
    const statues = interior(room).filter((cell) => level.map[cell] === Terrain.STATUE)
    expect(statues.length).toBe(2)
  })
})

describe('StoragePainter', () => {
  it('seals the room behind a barricade and owes the hero a liquid flame', () => {
    const [level, room] = withRoom('STORAGE')

    // A barricade door, or the bookshelf paintDoors substitutes one time in three.
    expect([Terrain.BARRICADE, Terrain.BOOKSHELF]).toContain(level.map[doorCell(room)])

    // The whole floor is the special tile, which is what keeps paintWater and
    // paintGrass -- which only ever rewrite Terrain.EMPTY -- out of the room.
    for (const cell of interior(room)) {
      expect(level.map[cell]).toBe(Terrain.EMPTY_SP)
    }

    // Three or four prizes go in, but identical items stack into one heap.
    expect(heapsIn(level, room).length).toBeGreaterThanOrEqual(1)
    expect(allItems(level).some((item) => item instanceof PotionOfLiquidFlame)).toBe(true)
  })
})

describe('MagicWellPainter', () => {
  it('sinks a well of one of the three waters in the middle, behind a plain door', () => {
    const seen = new Set<string>()
    for (let i = 0; i < 30 && seen.size < 3; i++) {
      const [level, room] = withRoom('MAGIC_WELL')

      const wells = interior(room).filter((cell) => level.map[cell] === Terrain.WELL)
      expect(wells.length).toBe(1)
      const [cell] = wells
      const x = cell % Level.WIDTH
      const y = Math.floor(cell / Level.WIDTH)
      expect(Math.abs(2 * x - (room.left + room.right))).toBeLessThanOrEqual(1)
      expect(Math.abs(2 * y - (room.top + room.bottom))).toBeLessThanOrEqual(1)
      // A regular door, which the level may paint as a secret one.
      expect([Terrain.DOOR, Terrain.SECRET_DOOR]).toContain(level.map[doorCell(room)])

      const waters = [WaterOfAwareness, WaterOfHealth, WaterOfTransmutation]
        .map((type) => level.blobs.get(type) as WellWater | undefined)
        .filter((water) => water !== undefined && water.cur[cell] === 1)
      expect(waters.length).toBe(1)
      seen.add((waters[0] as WellWater).constructor.name)
    }
    // All three waters come up.
    expect(seen.size).toBe(3)
  })
})

describe('LaboratoryPainter', () => {
  it('puts the pot in a far corner of a locked room, with two or three potions', () => {
    for (let i = 0; i < 10; i++) {
      const [level, room] = withRoom('LABORATORY')

      const pots = interior(room).filter((cell) => level.map[cell] === Terrain.ALCHEMY)
      expect(pots.length).toBe(1)
      const [cell] = pots
      const x = cell % Level.WIDTH
      const y = Math.floor(cell / Level.WIDTH)
      // A corner of the interior...
      expect([room.left + 1, room.right - 1]).toContain(x)
      expect([room.top + 1, room.bottom - 1]).toContain(y)
      // ...on the side away from the door.
      const door = room.entrance()
      if (door.x === room.left) expect(x).toBe(room.right - 1)
      if (door.x === room.right) expect(x).toBe(room.left + 1)
      if (door.y === room.top) expect(y).toBe(room.bottom - 1)
      if (door.y === room.bottom) expect(y).toBe(room.top + 1)

      expect((level.blobs.get(Alchemy) as Alchemy).cur[cell]).toBe(1)
      expect(level.map[doorCell(room)]).toBe(Terrain.LOCKED_DOOR)
      expect(allItems(level).some((item) => item instanceof IronKey)).toBe(true)

      const heaps = heapsIn(level, room)
      expect(heaps.length).toBeGreaterThanOrEqual(2)
      expect(heaps.length).toBeLessThanOrEqual(3)
      for (const heap of heaps) {
        expect(level.map[heap.pos]).toBe(Terrain.EMPTY_SP)
        expect(heap.items.every((item) => item instanceof Potion)).toBe(true)
      }
    }
  })
})

describe('ArmoryPainter', () => {
  it('locks three or four weapons, suits and bombs in with a statue in a far corner', () => {
    const counts = new Set<number>()
    let bombs = 0
    for (let i = 0; i < 40; i++) {
      const [level, room] = withRoom('ARMORY')

      expect(level.map[doorCell(room)]).toBe(Terrain.LOCKED_DOOR)
      expect(allItems(level).some((item) => item instanceof IronKey)).toBe(true)

      const statues = interior(room).filter((cell) => level.map[cell] === Terrain.STATUE)
      expect(statues.length).toBe(1)
      const x = statues[0] % Level.WIDTH
      const y = Math.floor(statues[0] / Level.WIDTH)
      expect([room.left + 1, room.right - 1]).toContain(x)
      expect([room.top + 1, room.bottom - 1]).toContain(y)

      const heaps = heapsIn(level, room)
      counts.add(heaps.length)
      for (const heap of heaps) {
        for (const item of heap.items) {
          expect(item instanceof Weapon || item instanceof Armor || item instanceof Bomb).toBe(true)
          if (item instanceof Bomb) {
            bombs++
            expect(item.getQuantity()).toBeGreaterThanOrEqual(1)
            expect(item.getQuantity()).toBeLessThanOrEqual(3)
          }
        }
      }
    }
    expect([...counts].sort()).toEqual([3, 4])
    expect(bombs).toBeGreaterThan(0)
  })
})

describe('GardenPainter', () => {
  it('grows grass under shafts of light, with a honeypot or sungrass', () => {
    let honeypots = 0
    let bushes = 0
    for (let i = 0; i < 30; i++) {
      const [level, room] = withRoom('GARDEN')

      // Tall grass round the edge, short grass inside it.
      for (const cell of interior(room)) {
        const x = cell % Level.WIDTH
        const y = Math.floor(cell / Level.WIDTH)
        const edge =
          x === room.left + 1 || x === room.right - 1 || y === room.top + 1 || y === room.bottom - 1
        const tile = level.map[cell]
        if (!edge) {
          expect(tile).toBe(Terrain.GRASS)
        }
      }

      const light = level.blobs.get(Foliage) as Foliage
      expect(interior(room).every((cell) => light.cur[cell] === 1)).toBe(true)

      const pots = heapsIn(level, room).filter((heap) => heap.items.some((item) => item instanceof Honeypot))
      const plants = interior(room).filter((cell) => level.plants.get(cell) instanceof Sungrass)
      // One or the other, never both.
      expect(pots.length > 0 !== plants.length > 0).toBe(true)
      honeypots += pots.length
      bushes += plants.length
      for (const cell of plants) {
        expect(level.map[cell]).toBe(Terrain.GRASS)
      }
    }
    expect(honeypots).toBeGreaterThan(0)
    expect(bushes).toBeGreaterThan(0)
  })
})

describe('AltarPainter', () => {
  it('sets the fire on a pedestal ringed with embers, across a chasm', () => {
    for (let i = 0; i < 10; i++) {
      const [level, room] = withRoom('ALTAR')

      const pedestals = interior(room).filter((cell) => level.map[cell] === Terrain.PEDESTAL)
      expect(pedestals.length).toBe(1)
      const [c] = pedestals
      for (const d of Level.NEIGHBOURS8) {
        expect(level.map[c + d]).toBe(Terrain.EMBERS)
      }

      const fire = level.blobs.get(SacrificialFire) as SacrificialFire
      expect(fire.cur[c]).toBe(5 + 3 * 5)
      // Everything else is chasm (or its edge, which Level.create redraws);
      // in the smallest rooms the embers fill the floor and there is none.
      for (const cell of interior(room)) {
        const tile = level.map[cell]
        expect(
          tile === Terrain.EMBERS ||
            tile === Terrain.PEDESTAL ||
            tile === Terrain.EMPTY_SP ||
            (Terrain.flags[tile] & Terrain.PIT) !== 0,
        ).toBe(true)
      }

      // The door reaches the altar without crossing the chasm: along a path
      // of special floor, or -- in a small room -- straight onto the embers.
      const door = doorCell(room)
      const reach = new Set<number>([door])
      const queue = [door]
      while (queue.length > 0) {
        const at = queue.shift() as number
        for (const d of Level.NEIGHBOURS8) {
          const n = at + d
          if (!reach.has(n) && room.insideCell(n) && Level.passable[n] && !Level.pit[n]) {
            reach.add(n)
            queue.push(n)
          }
        }
      }
      expect(Level.NEIGHBOURS8.some((d) => reach.has(c + d))).toBe(true)
    }
  })

  it('plants tall grass instead of the chasm on the floor above a boss', () => {
    // A chasm there would drop the hero into the boss's lair. As above, the
    // smallest rooms are all embers, so ask what every cell is.
    const [level, room] = withRoom('ALTAR', 4)
    for (const cell of interior(room)) {
      const tile = level.map[cell]
      expect((Terrain.flags[tile] & Terrain.PIT) !== 0).toBe(false)
      expect([
        Terrain.EMBERS,
        Terrain.PEDESTAL,
        Terrain.EMPTY_SP,
        Terrain.HIGH_GRASS,
        Terrain.GRASS,
      ]).toContain(tile)
    }
  })
})

describe('LibraryPainter', () => {
  it('lines a wall with bookshelves behind a locked door', () => {
    const [level, room] = withRoom('LIBRARY')

    const shelves = interior(room).filter((cell) => level.map[cell] === Terrain.BOOKSHELF)
    expect(shelves.length).toBeGreaterThanOrEqual(2)

    expect(level.map[doorCell(room)]).toBe(Terrain.LOCKED_DOOR)
    expect(heapsIn(level, room).length).toBeGreaterThanOrEqual(2)
    expect(allItems(level).some((item) => item instanceof IronKey)).toBe(true)
  })
})

describe('StatuePainter', () => {
  it('stands one live statue among the stone ones, armed and in the turn order', () => {
    const [level, room] = withRoom('STATUE')

    const statues = [...level.mobs].filter((mob) => mob instanceof Statue)
    expect(statues.length).toBe(1)

    const statue = statues[0]
    expect(interior(room)).toContain(statue.pos)
    expect(Actor.findChar(statue.pos)).toBe(statue)
    // It waits until struck.
    expect(statue.state).toBe(statue.PASSIVE)
    // It fights with a real weapon, not bare fists.
    expect(statue.damageRoll()).toBeGreaterThan(0)

    // A row of ordinary statues along the back wall.
    const stone = interior(room).filter((cell) => level.map[cell] === Terrain.STATUE)
    expect(stone.length).toBeGreaterThanOrEqual(2)

    expect(level.map[doorCell(room)]).toBe(Terrain.LOCKED_DOOR)
  })

  it('drops the weapon it was holding when it dies', () => {
    const [level] = withRoom('STATUE')
    const statue = [...level.mobs].find((mob) => mob instanceof Statue) as Statue

    const before = allHeaps(level).length
    statue.die(null)
    expect(allHeaps(level).length).toBeGreaterThan(before)
  })
})

describe('PoolPainter', () => {
  it('floods the room, puts three piranhas in it and the prize on a pedestal', () => {
    const [level, room] = withRoom('POOL')
    const cells = interior(room)

    const piranhas = [...level.mobs].filter((mob) => mob instanceof Piranha)
    expect(piranhas.length).toBe(3)
    for (const piranha of piranhas) {
      expect(cells).toContain(piranha.pos)
      expect(Level.water[piranha.pos]).toBe(true)
      expect(Actor.findChar(piranha.pos)).toBe(piranha)
    }

    // Everything but the pedestal the prize sits on is water.
    expect(cells.some((cell) => level.map[cell] === Terrain.PEDESTAL)).toBe(true)
    expect(cells.filter((cell) => level.map[cell] === Terrain.WATER).length).toBeGreaterThan(0)

    expect(heapsIn(level, room).length).toBe(1)
    expect(allItems(level).some((item) => item instanceof PotionOfInvisibility)).toBe(true)
  })

  it('kills a piranha the moment it is out of water', () => {
    const [level] = withRoom('POOL')
    const piranha = [...level.mobs].find((mob) => mob instanceof Piranha) as Piranha

    // Move it onto the entrance, which is never water.
    piranha.pos = level.entrance
    expect(Level.water[piranha.pos]).toBe(false)
    ;(piranha as unknown as { act(): boolean }).act()
    expect(piranha.isAlive()).toBe(false)
  })
})

describe('TrapsPainter', () => {
  it('floors the room with one kind of trap and owes the hero a levitation', () => {
    const [level, room] = withRoom('TRAPS')
    const cells = interior(room)

    const kinds = [Terrain.TOXIC_TRAP, Terrain.PARALYTIC_TRAP, Terrain.SUMMONING_TRAP]
    const used = kinds.filter((kind) => cells.some((cell) => level.map[cell] === kind))
    // Exactly one kind of trap, never a mixture -- or a chasm floor instead.
    const chasm = cells.some((cell) => Level.pit[cell])
    expect(used.length + (chasm ? 1 : 0)).toBe(1)

    // The prize waits on the far side, on a pedestal or in a chest.
    const prizes = heapsIn(level, room)
    expect(prizes.length).toBe(1)
    expect(cells.some((cell) => level.map[cell] === Terrain.PEDESTAL) || prizes[0].type === 'CHEST').toBe(
      true,
    )

    expect(allItems(level).some((item) => item instanceof PotionOfLevitation)).toBe(true)
    // Walked into, not unlocked.
    expect([Terrain.DOOR, Terrain.SECRET_DOOR]).toContain(level.map[doorCell(room)])
  })
})

describe('VaultPainter', () => {
  it('reaches all three of its branches, each behind an iron key', () => {
    let lockedChest = false
    let crystalChests = false
    let pedestal = false

    for (let i = 0; i < 90 && !(lockedChest && crystalChests && pedestal); i++) {
      const [level, room] = withRoom('VAULT')
      const heaps = heapsIn(level, room)

      if (heaps.some((heap) => heap.type === 'LOCKED_CHEST')) {
        lockedChest = true
        expect(allItems(level).some((item) => item instanceof GoldenKey)).toBe(true)
      }
      if (heaps.filter((heap) => heap.type === 'CRYSTAL_CHEST').length >= 2) {
        crystalChests = true
        expect(allItems(level).some((item) => item instanceof GoldenKey)).toBe(true)
      }
      if (interior(room).some((cell) => level.map[cell] === Terrain.PEDESTAL)) {
        pedestal = true
      }

      expect(level.map[doorCell(room)]).toBe(Terrain.LOCKED_DOOR)
    }

    expect(lockedChest).toBe(true)
    expect(crystalChests).toBe(true)
    expect(pedestal).toBe(true)
  })

  it('rings the room in the special tile that keeps water and grass out', () => {
    const [level, room] = withRoom('VAULT')

    // The painter fills the interior with EMPTY_SP and then the inner part with
    // EMPTY, so the outermost ring of floor stays special. That matters: the
    // inner floor can still be turned to water or grass by paintWater and
    // paintGrass, which only ever rewrite Terrain.EMPTY.
    let ring = 0
    for (let y = room.top + 1; y < room.bottom; y++) {
      for (let x = room.left + 1; x < room.right; x++) {
        const onRing =
          x === room.left + 1 || x === room.right - 1 || y === room.top + 1 || y === room.bottom - 1
        if (!onRing) {
          continue
        }
        // PEDESTAL, where a small room puts the prize on the ring itself.
        expect([Terrain.EMPTY_SP, Terrain.PEDESTAL]).toContain(level.map[x + y * Level.WIDTH])
        if (level.map[x + y * Level.WIDTH] === Terrain.EMPTY_SP) {
          ring++
        }
      }
    }
    expect(ring).toBeGreaterThan(0)
  })
})
