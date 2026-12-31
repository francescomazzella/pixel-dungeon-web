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

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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
import { Bundle } from '@/watabou/utils/Bundle'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Ballistica } from '@/pixeldungeon/mechanics/Ballistica'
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

  describe('shades.js', () => {
    type Shade = Mob & { blinks: number; gathered: number; GATHERING: Mob['state'] }
    async function install(): Promise<void> {
      const path = '../../../examples/mods/shades.js'
      Mods.loadModule = async () => (await import(/* @vite-ignore */ path)) as CodeModule
      await Mods.installCode('/* examples/mods/shades.js */')
      await Mods.applyInstalled()
    }
    /** A seeded first floor, cleared to an open hall 15 across; the hero in its middle. */
    function hall(): { hero: Hero; shade: Shade; middle: number } {
      run(21, 1)
      const level = Dungeon.level!
      for (const mob of [...level.mobs]) {
        level.mobs.delete(mob)
        Actor.remove(mob)
      }
      level.map.fill(Terrain.WALL)
      for (let y = 8; y < 23; y++) {
        for (let x = 8; x < 23; x++) {
          level.map[x + y * Level.WIDTH] = Terrain.EMPTY
        }
      }
      ;(level as unknown as { buildFlagMaps(): void }).buildFlagMaps()
      const hero = Dungeon.hero!
      const middle = 15 + 15 * Level.WIDTH
      hero.pos = middle
      const shade = new (Content.mobClass<new () => Shade>('shades:Shade'))()
      shade.pos = middle + 1
      level.mobs.add(shade)
      Actor.add(shade)
      shade.enemy = hero
      shade.state = shade.HUNTING
      return { hero, shade, middle }
    }

    it('installs, and its shade spawns on depths 2 to 4', async () => {
      await install()
      const shade = new (Content.mobClass<new () => Shade>('shades:Shade'))()
      expect(shade.name).toBe('shade')
      expect(shade.blinks).toBe(2)
      expect(Content.spawns().depths[3]!.some(([, id]) => id === 'shades:Shade')).toBe(true)
    })

    it('blinks away from a hero who closes in, to where it can still cast', async () => {
      await install()
      const { hero, shade, middle } = hall()
      // Pillars, so some cells nearby have no line to the hero.
      for (const offset of [2, -2, 2 * Level.WIDTH, -2 * Level.WIDTH, 3 + Level.WIDTH, -3 - Level.WIDTH]) {
        Dungeon.level!.map[middle + offset] = Terrain.WALL
      }
      ;(Dungeon.level as unknown as { buildFlagMaps(): void }).buildFlagMaps()
      for (let trial = 0; trial < 40; trial++) {
        shade.pos = middle + 1
        shade.blinks = 2
        shade.state = shade.HUNTING
        expect(shade.state.act(true, false)).toBe(true)
        expect(shade.blinks).toBe(1)
        expect(Level.distance(shade.pos, hero.pos)).toBeGreaterThanOrEqual(3)
        expect(Ballistica.cast(shade.pos, hero.pos, false, true)).toBe(hero.pos)
        expect(Level.passable[shade.pos]).toBe(true)
      }
    })

    it('cornered, with blinks but nowhere to blink to, fights', async () => {
      await install()
      const { hero, shade, middle } = hall()
      // A cell walled in but for the hero's side.
      const level = Dungeon.level!
      level.map.fill(Terrain.WALL)
      level.map[middle] = level.map[middle + 1] = Terrain.EMPTY
      ;(level as unknown as { buildFlagMaps(): void }).buildFlagMaps()
      const hp = hero.HP
      const attack = vi.spyOn(shade, 'doAttack').mockReturnValue(true)
      shade.state.act(true, false)
      expect(attack).toHaveBeenCalledWith(hero)
      expect(shade.state).toBe(shade.HUNTING)
      expect(shade.blinks).toBe(2)
      expect(hero.HP).toBe(hp)
    })

    it('out of blinks, backs off and gathers itself to blink again', async () => {
      await install()
      const { hero, shade } = hall()
      shade.blinks = 0
      const before = Level.distance(shade.pos, hero.pos)
      shade.state.act(true, false)
      expect(shade.state).toBe(shade.GATHERING)
      expect(Level.distance(shade.pos, hero.pos)).toBeGreaterThan(before)
      for (let turn = 1; turn < 6; turn++) {
        shade.state.act(true, false)
      }
      expect(shade.blinks).toBe(1)
      expect(shade.state).toBe(shade.HUNTING)
    })

    it('keeps its state of its own, and its blinks, in a save', async () => {
      await install()
      const { shade } = hall()
      shade.state = shade.GATHERING
      shade.blinks = 0
      shade.gathered = 3
      const bundle = new Bundle()
      bundle.put('shade', shade)
      const back = Bundle.read(Bundle.write(bundle))!.get('shade') as Shade
      expect(back.constructor).toBe(shade.constructor)
      expect(back.state).toBe(back.GATHERING)
      expect(back.blinks).toBe(0)
      expect(back.gathered).toBe(3)
    })

    it('frostbites with its hits: a point a turn, then gone, and it kills as itself', async () => {
      await install()
      const { hero } = hall()
      const Frostbite = Content.classOf<new () => Buff & { set(n: number): void }>('shades:Frostbite')
      Buff.affect(hero, Frostbite)!.set(3)
      const bite = hero.buff(Frostbite)!
      expect(bite.toString()).toBe('Frostbitten')
      const hp = hero.HP
      for (let turn = 0; turn < 3; turn++) {
        ;(bite as unknown as { act(): boolean }).act()
      }
      expect(hero.HP).toBe(hp - 3)
      expect(hero.buff(Frostbite)).toBeNull()
      const again = Buff.affect(hero, Frostbite)!
      again.set(1)
      hero.HP = 1
      ;(again as unknown as { act(): boolean }).act()
      expect(Dungeon.resultDescription).toBe('Frozen by a shade on level 1')
    })
  })

  describe('hollows.js', () => {
    async function install(): Promise<void> {
      const path = '../../../examples/mods/hollows.js'
      Mods.loadModule = async () => (await import(/* @vite-ignore */ path)) as CodeModule
      Mods.gameImage = (name) => name === 'tiles2.png' || name === 'water2.png'
      await Mods.installCode('/* examples/mods/hollows.js */')
      await Mods.applyInstalled()
      Mods.gameImage = realImage
    }
    /** Whether `to` can be walked to from `from` on `level`'s passable cells. */
    function walkable(level: Level, from: number, to: number): boolean {
      const seen = new Set([from])
      const queue = [from]
      for (let i = 0; i < queue.length; i++) {
        for (const n of Level.NEIGHBOURS8) {
          const next = queue[i]! + n
          if (
            !seen.has(next) &&
            next >= 0 &&
            next < Level.LENGTH &&
            (Level.passable[next] || level.map[next] === Terrain.EXIT)
          ) {
            seen.add(next)
            queue.push(next)
          }
        }
      }
      return seen.has(to)
    }

    it('makes depths 3 and 4 caverns, stair to stair, peopled and stocked', async () => {
      await install()
      let crabs = 0
      for (const seed of [3, 7, 12, 40]) {
        const floors = run(seed, 4)
        expect(floors.map((l) => Content.idOf(l))).toEqual([
          'levels.SewerLevel',
          'levels.SewerLevel',
          'hollows:Hollows',
          'hollows:Hollows',
        ])
        for (const level of floors.slice(2)) {
          // Its flag maps (passable), shared by all levels, made again for it.
          ;(level as unknown as { buildFlagMaps(): void }).buildFlagMaps()
          expect(level.tilesTex()).toBe('tiles2.png')
          expect(level.map[level.entrance]).toBe(Terrain.ENTRANCE)
          expect(level.map[level.exit]).toBe(Terrain.EXIT)
          expect(Level.distance(level.entrance, level.exit)).toBeGreaterThan(5)
          expect(walkable(level, level.entrance, level.exit)).toBe(true)
          expect(level.mobs.size).toBeGreaterThanOrEqual(3)
          for (const mob of level.mobs) {
            expect(Level.passable[mob.pos]).toBe(true)
            expect(walkable(level, level.entrance, mob.pos)).toBe(true)
            // None waiting at the stairs (the turn loop has not run: they are where they were put).
            expect(Level.distance(mob.pos, level.entrance)).toBeGreaterThanOrEqual(6)
            if (Content.idOf(mob) === 'hollows:PaleCrab') crabs++
          }
          const items = level.heaps.values().map((h) => Content.idOf(h.peek()!))
          // Its loot, and the food every floor places.
          expect(items.length).toBeGreaterThanOrEqual(4)
          expect(items.some((id) => id.startsWith('items.food.'))).toBe(true)
        }
      }
      expect(crabs).toBeGreaterThan(0)
    })

    it('places the strength potions and upgrade scrolls the run is owed', async () => {
      await install()
      let owed = 0
      for (const seed of [3, 7, 12, 40, 55, 81]) {
        const floors = run(seed, 4)
        const on = (level: Level): string[] => level.heaps.values().map((h) => Content.idOf(h.peek()!))
        const isOwed = (id: string): boolean =>
          id === 'items.potions.PotionOfStrength' || id === 'items.scrolls.ScrollOfUpgrade'
        expect(floors.flatMap(on).filter(isOwed).length).toBe(
          Dungeon.potionOfStrength + Dungeon.scrollsOfUpgrade,
        )
        owed += floors.slice(2).flatMap(on).filter(isOwed).length
      }
      // On the caverns too, not only the sewers.
      expect(owed).toBeGreaterThan(0)
    })

    it('grows the same caves from the same seed, and keeps them in a save', async () => {
      await install()
      const first = run(9, 3)[2]!
      const again = run(9, 3)[2]!
      expect(again.map).toEqual(first.map)
      const bundle = new Bundle()
      bundle.put('level', first)
      const back = Bundle.read(Bundle.write(bundle))!.get('level') as Level
      expect(Content.idOf(back)).toBe('hollows:Hollows')
      expect(back.map).toEqual(first.map)
      expect(back.exit).toBe(first.exit)
    })
  })

  describe('packrats.ts', () => {
    it('installs from its TypeScript, and a struck rat calls the pack within reach', async () => {
      const path = '../../../examples/mods/packrats.ts'
      Mods.loadModule = async () => (await import(/* @vite-ignore */ path)) as CodeModule
      await Mods.installCode('/* examples/mods/packrats.ts */')
      await Mods.applyInstalled()
      run(5, 1)
      const level = Dungeon.level!
      const Rat = Content.mobClass<new () => Mob>('packrats:PackRat')
      const [struck, near, far] = [new Rat(), new Rat(), new Rat()]
      struck.pos = level.entrance
      near.pos = level.entrance + 3
      far.pos = level.entrance + 9 * Level.WIDTH
      for (const r of [struck, near, far]) level.mobs.add(r)
      const near_ = vi.spyOn(near, 'beckon')
      const far_ = vi.spyOn(far, 'beckon')
      struck.damage(1, Dungeon.hero)
      expect(near_).toHaveBeenCalledWith(struck.pos)
      expect(far_).not.toHaveBeenCalled()
    })

    it('ships the .js that pnpm mod build makes of it', async () => {
      const { readFileSync } = await import('node:fs')
      const { compileMod } = await import('../../../scripts/compileMod')
      expect(readFileSync('examples/mods/packrats.js', 'utf8')).toBe(
        await compileMod('examples/mods/packrats.ts'),
      )
    })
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
