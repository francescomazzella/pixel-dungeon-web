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

// The last special rooms' contents: bombs, honeypots and their bees, the
// garden's light, the altar's fire, and the rat king.

import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import '@/pixeldungeon/registry'
import { Bundle } from '@/watabou/utils/Bundle'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Journal } from '@/pixeldungeon/Journal'
import { Statistics } from '@/pixeldungeon/Statistics'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Blob } from '@/pixeldungeon/actors/blobs/Blob'
import { Foliage } from '@/pixeldungeon/actors/blobs/Foliage'
import { Marked, SacrificialFire } from '@/pixeldungeon/actors/blobs/SacrificialFire'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Hunger } from '@/pixeldungeon/actors/buffs/Hunger'
import { Paralysis } from '@/pixeldungeon/actors/buffs/Paralysis'
import { Poison } from '@/pixeldungeon/actors/buffs/Poison'
import { Shadows } from '@/pixeldungeon/actors/buffs/Shadows'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { Rat } from '@/pixeldungeon/actors/mobs/Rat'
import { Bee } from '@/pixeldungeon/actors/mobs/npcs/Bee'
import { RatKing } from '@/pixeldungeon/actors/mobs/npcs/RatKing'
import { Level } from '@/pixeldungeon/levels/Level'
import type { Room } from '@/pixeldungeon/levels/Room'
import { SewerBossLevel } from '@/pixeldungeon/levels/SewerBossLevel'
import { SewerLevel } from '@/pixeldungeon/levels/SewerLevel'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { ScrollOfWipeOut } from '@/pixeldungeon/items/scrolls/ScrollOfWipeOut'
import { Bomb } from './Bomb'
import { Generator } from './Generator'
import { Gold } from './Gold'
import { Honeypot } from './Honeypot'
import type { Item } from './Item'

function newGame(depth = 3): Hero {
  Actor.clear()
  Dungeon.depth = depth
  Dungeon.challenges = 0
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)
  Journal.records.length = 0

  const hero = new Hero()
  Dungeon.hero = hero

  Dungeon.level = null as unknown as Level
  const level = new SewerLevel()
  level.create()
  Dungeon.level = level
  for (const mob of [...level.mobs]) {
    level.mobs.delete(mob)
  }
  // The floor may have rolled a garden or an altar of its own; the tests
  // here lay their own.
  level.blobs.clear()

  hero.pos = level.entrance
  Actor.add(hero)
  Buff.affect(hero, Hunger)
  return hero
}

/** A floor cell away from the hero whose eight neighbours are open floor, all laid bare. */
function openCell(): number {
  const hero = Dungeon.hero as Hero
  for (let cell = Level.WIDTH + 1; cell < Level.LENGTH - Level.WIDTH - 1; cell++) {
    if (Level.distance(cell, hero.pos) < 4) {
      continue
    }
    const around = [cell, ...Level.NEIGHBOURS8.map((d) => cell + d)]
    // No creature and no heap: a chest on the cell would turn a drop aside.
    if (
      around.every(
        (c) =>
          Level.passable[c] &&
          !Level.avoid[c] &&
          Actor.findChar(c) === null &&
          Dungeon.level.heaps.get(c) === null,
      )
    ) {
      for (const c of around) {
        Level.set(c, Terrain.EMPTY)
      }
      return cell
    }
  }
  throw new Error('no open cell')
}

/** Moves the hero, keeping the occupancy map in step as Char.move's callers do. */
function place(hero: Hero, cell: number): void {
  Actor.freeCell(hero.pos)
  hero.pos = cell
  Actor.occupyCell(hero)
}

function addRat(pos: number): Rat {
  const rat = new Rat()
  rat.pos = pos
  Dungeon.level.mobs.add(rat)
  Actor.add(rat)
  return rat
}

/** Lands an item on a cell as a throw does. */
function land(item: Item, cell: number): void {
  ;(item as unknown as { onThrow(cell: number): void }).onThrow(cell)
}

function act(actor: Actor): boolean {
  return (actor as unknown as { act(): boolean }).act()
}

beforeAll(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

beforeEach(() => {
  newGame()
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

describe('Bomb', () => {
  it('hurts and stuns everything round where it lands, less a roll of armour', () => {
    const cell = openCell()
    const centre = addRat(cell)
    const beside = addRat(cell + 1)
    const away = addRat(cell + 2)
    for (const rat of [centre, beside, away]) {
      rat.HP = rat.HT = 100
      rat.dr = () => 0
    }
    beside.dr = () => 4

    const between = vi.spyOn(Random, 'IntBetween').mockReturnValue(9)
    // The armour roll: 3 out of the beside rat's 4, nothing out of none.
    const int = vi.spyOn(Random, 'Int').mockImplementation((max: number) => (max > 0 ? 3 : 0))
    land(new Bomb(), cell)

    // Depth 3: 1 + 3 up to (excluding) 10 + 6.
    expect(between).toHaveBeenCalledWith(4, 16)
    expect(int).toHaveBeenCalledWith(4)
    expect(centre.HP).toBe(100 - 9)
    expect(beside.HP).toBe(100 - (9 - 3))
    expect(away.HP).toBe(100)
    expect(centre.buff(Paralysis)).not.toBeNull()
    expect(beside.buff(Paralysis)).not.toBeNull()
    expect(away.buff(Paralysis)).toBeNull()
  })

  it('blasts away what burns round it', () => {
    const cell = openCell()
    Level.set(cell + 1, Terrain.HIGH_GRASS)
    Level.set(cell - 1, Terrain.GRASS)
    land(new Bomb(), cell)
    expect(Dungeon.level.map[cell + 1]).not.toBe(Terrain.HIGH_GRASS)
    expect(Dungeon.level.map[cell - 1]).not.toBe(Terrain.GRASS)
  })

  it('kills a hero it lands beside, and says so', () => {
    const hero = Dungeon.hero as Hero
    const cell = openCell()
    place(hero, cell)
    hero.HP = 1
    const fail = vi.spyOn(Dungeon, 'fail').mockImplementation(() => {})
    land(new Bomb(), cell + 1)
    expect(hero.isAlive()).toBe(false)
    expect(fail).toHaveBeenCalledWith('Killed by an explosion of a bomb on level 3')
  })

  it('comes in ones to threes, at ten gold a bomb, always known', () => {
    const seen = new Set<number>()
    for (let i = 0; i < 60; i++) {
      const bomb = new Bomb().random() as Bomb
      seen.add(bomb.getQuantity())
      expect(bomb.price()).toBe(10 * bomb.getQuantity())
      expect(bomb.isIdentified()).toBe(true)
      expect(bomb.isUpgradable()).toBe(false)
    }
    expect([...seen].sort()).toEqual([1, 2, 3])
  })
})

describe('Honeypot', () => {
  it('lets a bee out where it shatters, as strong as the floor is deep', () => {
    const cell = openCell()
    land(new Honeypot(), cell)

    const bees = [...Dungeon.level.mobs].filter((mob) => mob instanceof Bee) as Bee[]
    expect(bees.length).toBe(1)
    const [bee] = bees
    expect(bee.pos).toBe(cell)
    expect(bee.HT).toBe((3 + 3) * 5)
    expect(bee.HP).toBe(bee.HT)
    expect(bee.attackSkill(bee)).toBe(9 + 3)
    expect(bee.flying).toBe(true)
    expect(bee.state).toBe(bee.WANDERING)
  })

  it('puts the bee beside a character already standing there, or nowhere if boxed in', () => {
    const cell = openCell()
    addRat(cell)
    land(new Honeypot(), cell)
    const [bee] = [...Dungeon.level.mobs].filter((mob) => mob instanceof Bee)
    expect([cell - Level.WIDTH, cell + 1, cell + Level.WIDTH, cell - 1]).toContain(bee.pos)

    newGame()
    const boxed = openCell()
    for (const c of [boxed, ...Level.NEIGHBOURS4.map((d) => boxed + d)]) {
      addRat(c)
    }
    land(new Honeypot(), boxed)
    expect([...Dungeon.level.mobs].some((mob) => mob instanceof Bee)).toBe(false)
  })

  it('can be shattered in hand, which spends a turn', () => {
    const hero = Dungeon.hero as Hero
    place(hero, openCell())
    const pot = new Honeypot()
    pot.collect(hero.belongings.backpack)
    expect(pot.actions(hero)).toContain(Honeypot.AC_SHATTER)

    pot.execute(hero, Honeypot.AC_SHATTER)
    expect([...hero.belongings.backpack].includes(pot)).toBe(false)
    const [bee] = [...Dungeon.level.mobs].filter((mob) => mob instanceof Bee)
    expect(Level.NEIGHBOURS4.map((d) => hero.pos + d)).toContain(bee.pos)
  })

  it('is worth fifty gold', () => {
    expect(new Honeypot().price()).toBe(50)
  })
})

describe('Bee', () => {
  it('weakens by a hit point a turn, and dies of it', () => {
    const bee = new Bee()
    bee.spawn(1)
    bee.HP = 2
    bee.pos = openCell()
    Dungeon.level.mobs.add(bee)
    Actor.add(bee)

    act(bee)
    expect(bee.HP).toBe(1)
    act(bee)
    expect(bee.isAlive()).toBe(false)
    expect(Dungeon.level.mobs.has(bee)).toBe(false)
  })

  it('goes for hostile things in sight, never the hero, and stirs up what it stings', () => {
    const cell = openCell()
    const bee = new Bee()
    bee.spawn(1)
    bee.pos = cell
    const rat = addRat(cell + 1)
    Level.fieldOfView.fill(false)
    Level.fieldOfView[rat.pos] = true

    const choose = () => (bee as unknown as { chooseEnemy(): unknown }).chooseEnemy()
    expect(choose()).toBe(rat)
    Level.fieldOfView[rat.pos] = false
    expect(choose()).toBeNull()

    // A friendly creature in sight is no enemy.
    const friend = new Bee()
    friend.pos = cell - 1
    Dungeon.level.mobs.add(friend)
    Level.fieldOfView[friend.pos] = true
    expect(choose()).toBeNull()

    const aggro = vi.spyOn(rat, 'aggro')
    expect(bee.attackProc(rat, 5)).toBe(5)
    expect(aggro).toHaveBeenCalledWith(bee)
  })

  it('cannot be poisoned, and keeps its strength across a save', () => {
    const bee = new Bee()
    bee.spawn(4)
    expect(bee.immunities().has(Poison)).toBe(true)

    const bundle = new Bundle()
    bee.storeInBundle(bundle)
    const back = new Bee()
    back.restoreFromBundle(bundle)
    expect(back.HT).toBe((3 + 4) * 5)
    expect(back.attackSkill(back)).toBe(9 + 4)
  })

  it('with no enemy, flies after the hero', () => {
    const hero = Dungeon.hero as Hero
    const cell = openCell()
    hero.pos = cell
    const bee = new Bee()
    bee.spawn(1)
    bee.pos = cell + 2 * Level.WIDTH
    bee.state.act(false, false)
    expect(Level.distance(bee.pos, hero.pos)).toBe(1)
  })
})

describe('the Generator', () => {
  it('rolls bombs and honeypots, two to one, as the MISC category', () => {
    let bombs = 0
    let pots = 0
    for (let i = 0; i < 600; i++) {
      const item = Generator.random('MISC')
      if (item instanceof Bomb) bombs++
      else if (item instanceof Honeypot) pots++
      else throw new Error(`MISC rolled ${item.constructor.name}`)
    }
    expect(bombs / pots).toBeGreaterThan(1.5)
    expect(bombs / pots).toBeLessThan(2.7)
  })
})

describe('Foliage', () => {
  function garden(cell: number): Foliage {
    return Blob.seed(cell, 1, Foliage)
  }

  it('melds the hero into the shadows while he stands in it with no enemy in sight', () => {
    const hero = Dungeon.hero as Hero
    const cell = openCell()
    const light = garden(cell)
    hero.pos = cell
    act(light)
    expect(hero.buff(Shadows)).not.toBeNull()
  })

  it('does not, with an enemy in sight or the hero out of it', () => {
    const hero = Dungeon.hero as Hero
    const cell = openCell()
    const light = garden(cell)
    hero.pos = cell + 1
    act(light)
    expect(hero.buff(Shadows)).toBeNull()

    hero.pos = cell
    vi.spyOn(hero, 'countVisibleEnemies').mockReturnValue(1)
    act(light)
    expect(hero.buff(Shadows)).toBeNull()
  })

  it('grows burnt ground back as grass, never spreads, and records the garden', () => {
    const cell = openCell()
    Level.set(cell, Terrain.EMBERS)
    const light = garden(cell)
    Dungeon.visible[cell] = true

    act(light)
    expect(Dungeon.level.map[cell]).toBe(Terrain.GRASS)
    expect(light.volume).toBe(1)
    expect(Level.NEIGHBOURS8.every((d) => light.cur[cell + d] === 0)).toBe(true)
    expect(Journal.records.map((r) => r.feature)).toEqual(['GARDEN'])
  })
})

describe('SacrificialFire', () => {
  function altar(volume: number): [number, SacrificialFire] {
    const cell = openCell()
    return [cell, Blob.seed(cell, volume, SacrificialFire)]
  }

  it('marks whatever stands in it, and records the altar', () => {
    const [cell, fire] = altar(20)
    const rat = addRat(cell)
    Dungeon.visible[cell] = true
    act(fire)
    expect(rat.buff(Marked)).not.toBeNull()
    expect(Journal.records.map((r) => r.feature)).toEqual(['SACRIFICIAL_FIRE'])
  })

  it('takes the experience of a marked creature that dies, and is fed', () => {
    const hero = Dungeon.hero as Hero
    hero.lvl = 1
    const [cell, fire] = altar(20)
    const rat = addRat(cell + 1)
    ;(rat as unknown as { EXP: number }).EXP = 2
    Buff.affectFor(rat, Marked, Marked.DURATION)
    vi.spyOn(Random, 'IntRange').mockReturnValue(3)

    rat.die(null)
    expect(fire.volume).toBe(20 - 2 * 3)
    expect(fire.cur[cell]).toBe(20 - 6)
  })

  it('once fed in full, goes out and leaves a scroll of wipe out on the altar', () => {
    const [cell, fire] = altar(5)
    Journal.add('SACRIFICIAL_FIRE')
    const rat = addRat(cell + 1)
    ;(rat as unknown as { EXP: number }).EXP = 5
    Buff.affectFor(rat, Marked, Marked.DURATION)

    rat.die(null)
    expect(fire.volume).toBe(0)
    const onAltar = Dungeon.level.heaps.get(cell)?.items ?? []
    const around = Level.NEIGHBOURS8.flatMap((d) =>
      (Dungeon.level.heaps.get(cell + d)?.items ?? []).map((i) => i.constructor.name + '@' + d),
    )
    expect(
      onAltar.some((item) => item instanceof ScrollOfWipeOut),
      JSON.stringify({
        onAltar: onAltar.map((i) => i.constructor.name),
        around,
        tile: Dungeon.level.map[cell],
      }),
    ).toBe(true)
    expect(Journal.records).toEqual([])
  })

  it('a creature worth no experience is unworthy, and an unmarked death is nothing', () => {
    const hero = Dungeon.hero as Hero
    const [cell, fire] = altar(20)
    const rat = addRat(cell + 1)
    hero.lvl = 30 // past the rat's maxLvl: it is worth nothing to him
    Buff.affectFor(rat, Marked, Marked.DURATION)
    rat.die(null)
    expect(fire.volume).toBe(20)

    const plain = addRat(cell + 2)
    hero.lvl = 1
    plain.die(null)
    expect(fire.volume).toBe(20)
  })

  it('a mark that runs out on a living creature sacrifices nothing', () => {
    const [cell, fire] = altar(20)
    const rat = addRat(cell + 1)
    const mark = Buff.affectFor(rat, Marked, Marked.DURATION) as Marked
    mark.detach()
    expect(rat.isAlive()).toBe(true)
    expect(fire.volume).toBe(20)
  })

  it('a marked hero who dies gives his whole level', () => {
    const hero = Dungeon.hero as Hero
    const [, fire] = altar(100)
    hero.lvl = 3
    Buff.affectFor(hero, Marked, Marked.DURATION)
    hero.HP = 0
    SacrificialFire.sacrifice(hero)
    expect(fire.volume).toBe(100 - hero.maxExp())
  })

  it('finds its cell again after a save', () => {
    const [cell, fire] = altar(20)
    const bundle = new Bundle()
    fire.storeInBundle(bundle)
    const back = new SacrificialFire()
    back.restoreFromBundle(bundle)
    act(back)
    expect(back.volume).toBe(20)
    expect(back.cur[cell]).toBe(20)
  })
})

describe('Level.plant', () => {
  it('replaces a plant on a floor still being built, where withering cannot run', () => {
    const level = Dungeon.level
    const cell = openCell()
    Dungeon.level = null as unknown as Level
    try {
      const first = level.plant(new (Generator.random('SEED').constructor as new () => never)(), cell)
      const second = level.plant(new (Generator.random('SEED').constructor as new () => never)(), cell)
      expect(level.plants.get(cell)).toBe(second)
      expect(second).not.toBe(first)
    } finally {
      Dungeon.level = level
    }
  })
})

describe('the rat king', () => {
  /** Builds depth 5 until the rat king gets his room. */
  function kingsFloor(): [SewerBossLevel, Room, RatKing] {
    for (let i = 0; i < 100; i++) {
      Actor.clear()
      Statistics.deepestFloor = 4
      Dungeon.depth = 4
      Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)
      const hero = new Hero()
      Dungeon.hero = hero
      HeroClasses.initHero('WARRIOR', hero)

      const level = Dungeon.newLevel() as SewerBossLevel
      Dungeon.switchLevel(level, level.entrance)
      const king = [...level.mobs].find((mob) => mob instanceof RatKing) as RatKing | undefined
      if (king !== undefined) {
        const rooms = (level as unknown as { rooms: Set<Room> }).rooms
        const room = [...rooms].find((r) => r.type === 'RAT_KING') as Room
        return [level, room, king]
      }
    }
    throw new Error('the rat king never got a room')
  }

  it('sleeps in a hidden room of chests, one of them a mimic', () => {
    const [level, room, king] = kingsFloor()
    expect(room.insideCell(king.pos)).toBe(true)
    expect(king.state).toBe(king.SLEEPEING)

    const door = room.entrance()
    const doorCell = door.x + door.y * Level.WIDTH
    expect(level.map[doorCell]).toBe(Terrain.SECRET_DOOR)

    const heaps: { type: string; items: Item[] }[] = []
    for (let y = room.top + 1; y < room.bottom; y++) {
      for (let x = room.left + 1; x < room.right; x++) {
        const heap = level.heaps.get(x + y * Level.WIDTH)
        if (heap !== null) {
          heaps.push(heap)
        }
      }
    }
    expect(heaps.filter((h) => h.type === 'MIMIC').length).toBe(1)
    expect(heaps.filter((h) => h.type !== 'MIMIC').every((h) => h.type === 'CHEST')).toBe(true)
    // Mostly a little gold.
    for (const h of heaps) {
      for (const item of h.items) {
        if (item instanceof Gold) {
          expect(item.getQuantity()).toBeLessThanOrEqual(5)
        }
      }
    }
    // None right beside the door.
    for (const d of Level.NEIGHBOURS4) {
      expect(level.heaps.get(doorCell + d)).toBeNull()
    }
  })

  it('cannot be hurt or touched by buffs, and wakes when spoken to', () => {
    const king = new RatKing()
    king.HP = king.HT = 10
    king.damage(5, new Rat())
    expect(king.HP).toBe(10)
    Buff.affect(king, Paralysis)
    expect(king.buff(Paralysis)).toBeNull()
    expect(king.defenseSkill(new Rat())).toBe(1000)

    const yell = vi.spyOn(king, 'yell').mockImplementation(() => {})
    king.interact()
    expect(yell).toHaveBeenCalledWith("I'm not sleeping!")
    expect(king.state).toBe(king.WANDERING)
    king.interact()
    expect(yell).toHaveBeenLastCalledWith(
      "What is it? I have no time for this nonsense. My kingdom won't rule itself!",
    )
  })
})
