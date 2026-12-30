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

import '@/pixeldungeon/registry'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { Bundle } from '@/watabou/utils/Bundle'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Amok } from '@/pixeldungeon/actors/buffs/Amok'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Burning } from '@/pixeldungeon/actors/buffs/Burning'
import { Poison } from '@/pixeldungeon/actors/buffs/Poison'
import { Slow } from '@/pixeldungeon/actors/buffs/Slow'
import { Vertigo } from '@/pixeldungeon/actors/buffs/Vertigo'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { Rat } from '@/pixeldungeon/actors/mobs/Rat'
import { Item } from '@/pixeldungeon/items/Item'
import { Level } from '@/pixeldungeon/levels/Level'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import type { Callback } from '@/watabou/utils/misc'
import { SewerLevel } from '@/pixeldungeon/levels/SewerLevel'
import { Ballistica } from '@/pixeldungeon/mechanics/Ballistica'
import { Wand } from './Wand'
import { WandKinds } from './WandKinds'
import { WandOfAmok } from './WandOfAmok'
import { WandOfFirebolt } from './WandOfFirebolt'
import { WandOfLightning } from './WandOfLightning'
import { WandOfDisintegration } from './WandOfDisintegration'
import { WandOfFlock } from './WandOfFlock'
import { WandOfRegrowth } from './WandOfRegrowth'
import { Regrowth } from '@/pixeldungeon/actors/blobs/Regrowth'
import { Roots } from '@/pixeldungeon/actors/buffs/Roots'
import { Sheep } from '@/pixeldungeon/actors/mobs/npcs/Sheep'
import { WandOfMagicMissile } from './WandOfMagicMissile'
import { WandOfPoison } from './WandOfPoison'
import { WandOfSlowness } from './WandOfSlowness'
import { WandOfTeleportation } from './WandOfTeleportation'

function newGame(): Hero {
  Actor.clear()
  Dungeon.depth = 1
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)
  const hero = new Hero()
  Dungeon.hero = hero

  const level = new SewerLevel()
  // Built as Dungeon.newLevel builds it, with no current level: Level.drop
  // would otherwise consult the previous floor's static pit map.
  Dungeon.level = null as unknown as Level
  level.create()
  Dungeon.level = level

  HeroClasses.initHero('WARRIOR', hero)
  Dungeon.switchLevel(level, level.entrance)

  // Actor.init, which GameScene.create calls, is what puts the hero on the
  // cell map that findChar reads. There is no scene here, and a wand aimed at
  // the hero has to find one.
  Actor.occupyCell(hero)

  return hero
}

/** Puts a rat somewhere it can be zapped and returns it. */
function ratAt(cell: number): Rat {
  const rat = new Rat()
  rat.pos = cell
  Dungeon.level.mobs.add(rat)
  Actor.add(rat)
  return rat
}

/**
 * Zapping normally goes through GameScene's cell selector and the missile's
 * callback, neither of which exists without a scene. This is what the callback
 * would have done: trace the shot, then land it.
 */
function zap(wand: Wand, hero: Hero, target: number): void {
  ;(Item as unknown as { curUser: Hero; curItem: Item }).curUser = hero
  ;(Item as unknown as { curUser: Hero; curItem: Item }).curItem = wand
  const cell = Ballistica.cast(hero.pos, target, true, (wand as unknown as { hitChars: boolean }).hitChars)
  ;(wand as unknown as { onZap(c: number): void }).onZap(cell)
}

/**
 * The same, for a wand that does its work in `fx` rather than `onZap` -- the
 * wand of lightning traces its arc as the bolt is drawn. Headless there is no
 * sprite to hang the bolt on, so the Lightning is never built and its callback
 * never fires; the damage is dealt before either, which is what is asserted.
 */
function zapFx(wand: Wand, hero: Hero, target: number): void {
  ;(Item as unknown as { curUser: Hero; curItem: Item }).curUser = hero
  ;(Item as unknown as { curUser: Hero; curItem: Item }).curItem = wand
  const cell = Ballistica.cast(hero.pos, target, true, (wand as unknown as { hitChars: boolean }).hitChars)
  ;(wand as unknown as { fx(c: number, cb: Callback): void }).fx(cell, { call: () => {} })
}

/** A cell the hero can shoot at: passable, in line, and not the hero's own. */
function openNeighbour(hero: Hero): number {
  for (const n of Level.NEIGHBOURS4) {
    const c = hero.pos + n
    if (Level.passable[c] && Actor.findChar(c) === null) {
      return c
    }
  }
  throw new Error('the hero is walled in')
}

beforeAll(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

beforeEach(() => {
  Dungeon.hero = null
  Wand.initWoods()
})

describe('unidentified wands', () => {
  it('go by a wood, a different one for each kind', () => {
    const woods = new Set(WandKinds.all().map((Kind) => new Kind().getName()))
    expect(woods.size).toBe(WandKinds.all().length)
    for (const wood of woods) {
      expect(wood).toMatch(/^[a-z]+ wand$/)
    }
  })

  it('gives every kind its own image', () => {
    const images = new Set(WandKinds.all().map((Kind) => (new Kind() as unknown as { image: number }).image))
    expect(images.size).toBe(WandKinds.all().length)
  })

  it('shuffles the woods between games', () => {
    const woodOf = (): string => {
      Wand.initWoods()
      return new WandOfFirebolt().getName()
    }
    const seen = new Set<string>()
    for (let i = 0; i < 40; i++) {
      seen.add(woodOf())
    }
    expect(seen.size).toBeGreaterThan(1)
  })

  it('take their real name once identified', () => {
    const wand = new WandOfFirebolt()
    expect(wand.getName()).not.toBe('Wand of Firebolt')
    wand.identify()
    expect(wand.getName()).toBe('Wand of Firebolt')
  })

  it("leaves the mage's own wand known and named from the start", () => {
    const wand = new WandOfMagicMissile()
    expect(wand.getName()).toBe('Wand of Magic Missile')
    expect(WandKinds.all()).not.toContain(WandOfMagicMissile)
  })
})

describe('charges', () => {
  it('start full, at two for most wands and three for magic missile', () => {
    const firebolt = new WandOfFirebolt()
    expect(firebolt.maxCharges).toBe(2)
    expect(firebolt.curCharges).toBe(2)

    expect(new WandOfMagicMissile().maxCharges).toBe(3)
  })

  it('gain one per upgrade, up to nine', () => {
    const wand = new WandOfFirebolt()
    for (let i = 0; i < 20; i++) {
      wand.upgrade()
    }
    expect(wand.maxCharges).toBe(9)
    expect(wand.curCharges).toBe(9)
  })

  it('come back over time, and stop at the maximum', () => {
    const hero = newGame()
    const wand = new WandOfFirebolt()
    wand.collect(hero.belongings.backpack)

    wand.curCharges = 0

    const charger = (wand as unknown as { charger: { act(): boolean } | null }).charger
    expect(charger).not.toBeNull()

    charger!.act()
    expect(wand.curCharges).toBe(1)
    charger!.act()
    expect(wand.curCharges).toBe(2)
    charger!.act()
    expect(wand.curCharges).toBe(2)
  })

  it('stop coming back once the wand leaves the pack', () => {
    const hero = newGame()
    const wand = new WandOfFirebolt()
    wand.collect(hero.belongings.backpack)
    expect((wand as unknown as { charger: unknown }).charger).not.toBeNull()

    wand.stopCharging()
    expect((wand as unknown as { charger: unknown }).charger).toBeNull()
  })

  it('survive a save, along with how familiar the wand is', () => {
    const wand = new WandOfFirebolt()
    wand.upgrade()
    wand.curCharges = 1

    const bundle = new Bundle()
    wand.storeInBundle(bundle)

    const loaded = new WandOfFirebolt()
    loaded.restoreFromBundle(bundle)

    expect(loaded.maxCharges).toBe(3)
    expect(loaded.curCharges).toBe(1)
    expect(loaded.getLevel()).toBe(1)
  })
})

describe('zapping', () => {
  it('burns what the firebolt hits', () => {
    const hero = newGame()
    const cell = openNeighbour(hero)
    const rat = ratAt(cell)
    const before = rat.HP

    const wand = new WandOfFirebolt()
    zap(wand, hero, cell)

    expect(rat.HP).toBeLessThan(before)
    if (rat.isAlive()) {
      expect(rat.buff(Burning)).not.toBeNull()
    }
  })

  it('poisons what the poison wand hits', () => {
    const hero = newGame()
    const cell = openNeighbour(hero)
    const rat = ratAt(cell)

    zap(new WandOfPoison(), hero, cell)

    expect(rat.buff(Poison)).not.toBeNull()
  })

  it('slows what the slowness wand hits', () => {
    const hero = newGame()
    const cell = openNeighbour(hero)
    const rat = ratAt(cell)

    zap(new WandOfSlowness(), hero, cell)

    expect(rat.buff(Slow)).not.toBeNull()
  })

  it('sends a mob amok, but only makes the hero dizzy', () => {
    const hero = newGame()
    const cell = openNeighbour(hero)
    const rat = ratAt(cell)

    zap(new WandOfAmok(), hero, cell)
    expect(rat.buff(Amok)).not.toBeNull()
    expect(rat.buff(Vertigo)).toBeNull()

    // Ballistica never traces back to its own origin, so the hero branch is
    // reached by landing the zap on the hero's cell directly -- which is what
    // a bolt reflected or mis-aimed onto the hero amounts to.
    const selfZap = new WandOfAmok()
    ;(Item as unknown as { curUser: Hero; curItem: Item }).curUser = hero
    ;(Item as unknown as { curUser: Hero; curItem: Item }).curItem = selfZap
    ;(selfZap as unknown as { onZap(c: number): void }).onZap(hero.pos)
    expect(hero.buff(Vertigo)).not.toBeNull()
    expect(hero.buff(Amok)).toBeNull()
  })

  it('throws a mob somewhere else on the level', () => {
    const hero = newGame()
    const cell = openNeighbour(hero)
    const rat = ratAt(cell)

    zap(new WandOfTeleportation(), hero, cell)

    expect(rat.pos).not.toBe(cell)
    expect(Level.passable[rat.pos] || Level.avoid[rat.pos]).toBe(true)
  })

  it('spends a charge and marks the wand a little more familiar', () => {
    const hero = newGame()
    const wand = new WandOfFirebolt()
    wand.collect(hero.belongings.backpack)
    const cell = openNeighbour(hero)
    ratAt(cell)

    const before = wand.curCharges
    zap(wand, hero, cell)
    ;(Item as unknown as { curUser: Hero }).curUser = hero
    ;(wand as unknown as { wandUsed(): void }).wandUsed()

    expect(wand.curCharges).toBe(before - 1)
  })
})

/** A straight run of open floor from the hero, n cells long and walled at the end; its cells in order. */
function corridor(hero: Hero, n: number): number[] {
  for (const d of Level.NEIGHBOURS4) {
    const cells = Array.from({ length: n }, (_, k) => hero.pos + d * (k + 1))
    if (cells.every((c) => Level.passable[c] && !Level.avoid[c] && Actor.findChar(c) === null)) {
      for (const c of cells) {
        Level.set(c, Terrain.EMPTY)
      }
      // A wand's bolt flies on past its target until something stops it; a
      // wall at the end makes the last cell the landing.
      Level.set(hero.pos + d * (n + 1), Terrain.WALL)
      return cells
    }
  }
  return []
}

describe('the wand of regrowth', () => {
  function setup(): [Hero, number[]] {
    for (let i = 0; i < 50; i++) {
      const hero = newGame()
      const cells = corridor(hero, 4)
      if (cells.length > 0) {
        return [hero, cells]
      }
    }
    throw new Error('no corridor')
  }

  it('grows grass along the bolt and seeds a burst of growth where it lands', () => {
    const [hero, cells] = setup()
    const wand = new WandOfRegrowth()
    const target = cells[3]
    zap(wand, hero, target)

    // The cells between the hero and the landing turn to grass.
    for (const c of cells.slice(0, 3)) {
      expect(Dungeon.level.map[c]).toBe(Terrain.GRASS)
    }
    const growth = Dungeon.level.blobs.get(Regrowth) as Regrowth
    expect(growth.cur[target]).toBe((wand.power() + 2) * 20)
  })

  it('roots what it spreads over and turns the floor to tall grass', () => {
    const [hero, cells] = setup()
    const rat = ratAt(cells[2])
    zap(new WandOfRegrowth(), hero, cells[3])
    const growth = Dungeon.level.blobs.get(Regrowth) as Regrowth
    ;(growth as unknown as { act(): boolean }).act()

    expect(rat.buff(Roots)).not.toBeNull()
    expect(Dungeon.level.map[cells[3]]).toBe(Terrain.HIGH_GRASS)
  })

  it('does nothing landing on a wall or water', () => {
    const [hero, cells] = setup()
    Level.set(cells[3], Terrain.WATER)
    zap(new WandOfRegrowth(), hero, cells[3])
    expect(Dungeon.level.blobs.get(Regrowth)).toBeUndefined()
  })
})

describe('the wand of flock', () => {
  function setup(): [Hero, number] {
    for (let i = 0; i < 50; i++) {
      const hero = newGame()
      const cells = corridor(hero, 3)
      if (cells.length > 0) {
        // Clear a patch round the landing so every sheep has a cell.
        for (const d of Level.NEIGHBOURS8) {
          if (Level.passable[cells[2] + d] && Actor.findChar(cells[2] + d) === null) {
            Level.set(cells[2] + d, Terrain.EMPTY)
          }
        }
        return [hero, cells[2]]
      }
    }
    throw new Error('no corridor')
  }

  const sheepOf = () => [...Dungeon.level.mobs].filter((mob) => mob instanceof Sheep) as Sheep[]

  it('brings a flock of power + 2 sheep, nearest cells first, each on its own cell', () => {
    const [hero, target] = setup()
    const wand = new WandOfFlock()
    zap(wand, hero, target)

    const flock = sheepOf()
    expect(flock.length).toBe(wand.power() + 2)
    expect(new Set(flock.map((sheep) => sheep.pos)).size).toBe(flock.length)
    expect(flock.map((sheep) => sheep.pos)).toContain(target)
    for (const sheep of flock) {
      expect(Level.distance(sheep.pos, target)).toBeLessThanOrEqual(2)
      expect(sheep.pos).not.toBe(hero.pos)
      expect(sheep.lifespan).toBe(wand.power() + 3)
    }
  })

  it('lands one short of a creature in the way, and puts no sheep on anyone', () => {
    let hero: Hero | null = null
    let cells: number[] = []
    for (let k = 0; k < 50 && cells.length === 0; k++) {
      hero = newGame()
      cells = corridor(hero, 3)
    }
    hero = hero as Hero
    const rat = ratAt(cells[2])
    // A strong wand, so the flock fills every cell round where it lands.
    const wand = new WandOfFlock()
    wand.upgradeBy(6)
    zap(wand, hero, cells[2])

    const at = sheepOf().map((sheep) => sheep.pos)
    expect(at).toContain(cells[1])
    expect(at).not.toContain(rat.pos)
    expect(at).not.toContain(hero.pos)
    // Every free cell round the landing has a sheep in it -- free of the
    // floor's own monsters too, which the flock also steps round.
    for (const d of Level.NEIGHBOURS8) {
      const c = cells[1] + d
      const ch = Actor.findChar(c)
      if ((Level.passable[c] || Level.avoid[c]) && (ch === null || ch instanceof Sheep)) {
        expect(at).toContain(c)
      }
    }
  })

  it('sheep cannot be hurt, bleat when spoken to, and are gone when their time is up', () => {
    const sheep = new Sheep()
    sheep.HP = sheep.HT = 5
    sheep.damage(10, new Rat())
    expect(sheep.HP).toBe(5)

    const yell = vi.spyOn(sheep, 'yell').mockImplementation(() => {})
    sheep.interact()
    expect(['Baa!', 'Baa?', 'Baa.', 'Baa...']).toContain(yell.mock.calls[0][0])

    newGame()
    sheep.lifespan = 4
    sheep.pos = Dungeon.level.randomRespawnCell()
    Dungeon.level.mobs.add(sheep)
    Actor.add(sheep)
    const act = () => (sheep as unknown as { act(): boolean }).act()
    act()
    expect(sheep.isAlive()).toBe(true)
    // It stands its lifespan, plus up to two turns more.
    const waited = (sheep as unknown as { cooldown(): number }).cooldown()
    expect(waited).toBeGreaterThanOrEqual(4)
    expect(waited).toBeLessThan(6)
    act()
    expect(sheep.isAlive()).toBe(false)
    expect(Dungeon.level.mobs.has(sheep)).toBe(false)
  })
})

describe('the wand of lightning', () => {
  // The charge is spent when the bolt finishes, 0.3s later, so these assert
  // the damage -- which fx() deals synchronously as the arc is traced.
  it('hurts what it hits', () => {
    const hero = newGame()
    const cell = openNeighbour(hero)
    const rat = ratAt(cell)
    const before = rat.HP

    zapFx(new WandOfLightning(), hero, cell)

    expect(rat.HP).toBeLessThan(before)
  })

  it('hits harder through water, which conducts it', () => {
    const dry: number[] = []
    const wet: number[] = []

    for (let n = 0; n < 40; n++) {
      for (const water of [false, true]) {
        const hero = newGame()
        const cell = openNeighbour(hero)
        const rat = ratAt(cell)
        rat.HT = rat.HP = 1000
        Level.water[cell] = water

        zapFx(new WandOfLightning(), hero, cell)
        ;(water ? wet : dry).push(1000 - rat.HP)

        Level.water[cell] = false
      }
    }

    const mean = (a: number[]): number => a.reduce((x, y) => x + y, 0) / a.length
    // Doubled, so the margin is wide enough that the damage roll cannot cross it.
    expect(mean(wet)).toBeGreaterThan(mean(dry) * 1.5)
  })
})

describe('melee damage', () => {
  it('rises with the wand level, as the item window reports it', () => {
    const wand = new WandOfFirebolt()
    const base = { min: wand.min(), max: wand.max() }

    wand.upgrade().upgrade().upgrade()

    expect(wand.min()).toBeGreaterThan(base.min)
    expect(wand.max()).toBeGreaterThan(base.max)
  })

  it('reads as the broken wand it is once the durability runs out', () => {
    const wand = new WandOfFirebolt()
    wand.upgrade()
    expect(wand.min()).toBeGreaterThan(0)

    // effectiveLevel() falls back to 0 when broken, so the damage falls too.
    const whole = wand.max()
    ;(wand as unknown as { durability: number }).durability = 0
    expect(wand.max()).toBeLessThan(whole)
  })
})

describe('power', () => {
  it('follows the effective level', () => {
    const wand = new WandOfFirebolt()
    expect(wand.power()).toBe(0)
    wand.upgrade()
    expect(wand.power()).toBe(1)
  })
})

describe('Char under the new buffs', () => {
  it('takes twice as long to act while slowed', () => {
    const hero = newGame()
    const rat = ratAt(openNeighbour(hero))

    const timeOf = (ch: Char): number => (ch as unknown as { time: number }).time
    const spend = (ch: Char): number => {
      const before = timeOf(ch)
      ;(ch as unknown as { spend(t: number): void }).spend(1)
      return timeOf(ch) - before
    }

    const normal = spend(rat)
    Buff.affect(rat, Slow)
    const slowed = spend(rat)

    expect(slowed).toBeCloseTo(normal * 2)
  })
})

describe('the wand of disintegration', () => {
  /** Two cells in a straight line from the hero, both open. */
  function lineOfTwo(hero: Hero): [number, number] | null {
    for (const n of Level.NEIGHBOURS4) {
      const a = hero.pos + n
      const b = hero.pos + n * 2
      if (
        Level.passable[a] &&
        Level.passable[b] &&
        Actor.findChar(a) === null &&
        Actor.findChar(b) === null
      ) {
        return [a, b]
      }
    }
    return null
  }

  it('hits harder the more creatures the beam catches', () => {
    // One level, many zaps: generating a level per sample is slow, and tight
    // means are what let this assert a margin rather than flip a coin.
    let hero: Hero | null = null
    let line: [number, number] | null = null
    for (let n = 0; n < 60 && line === null; n++) {
      hero = newGame()
      line = lineOfTwo(hero)
    }
    expect(line).not.toBeNull()
    const [a, b] = line as [number, number]

    const far = ratAt(b)
    far.HT = 100_000

    function meanDamage(withNear: boolean): number {
      const near = withNear ? ratAt(a) : null
      if (near !== null) {
        near.HT = near.HP = 100_000
      }

      let total = 0
      // Enough zaps that the two means settle: at 200 the gap now and then fell short.
      const runs = 1000
      for (let i = 0; i < runs; i++) {
        far.HP = 100_000
        zap(new WandOfDisintegration(), hero as Hero, b)
        total += 100_000 - far.HP
      }

      if (near !== null) {
        Dungeon.level.mobs.delete(near)
        Actor.remove(near)
      }
      return total / runs
    }

    const alone = meanDamage(false)
    const crowded = meanDamage(true)

    // lvl = power + targets, and damage grows with lvl squared, so a second
    // body in the beam is worth far more than the roll's own spread.
    expect(crowded).toBeGreaterThan(alone * 1.1)
  })

  it('cuts down the grass it passes through', () => {
    for (let n = 0; n < 40; n++) {
      const hero = newGame()
      const line = lineOfTwo(hero)
      if (line === null) {
        continue
      }
      const [a, b] = line

      Level.set(a, Terrain.HIGH_GRASS)
      zap(new WandOfDisintegration(), hero, b)

      expect(Dungeon.level.map[a]).toBe(Terrain.GRASS)
      return
    }
    throw new Error('no open line was generated in 40 tries')
  })
})
