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
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Ooze } from '@/pixeldungeon/actors/buffs/Ooze'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { Goo } from '@/pixeldungeon/actors/mobs/Goo'
import { RatKing } from '@/pixeldungeon/actors/mobs/npcs/RatKing'
import { Level } from './Level'
import { SewerBossLevel } from './SewerBossLevel'
import { Terrain } from './Terrain'

const LEVELS = 150

/** Builds depth 5 the way the stairs from depth 4 do. */
function bossFloor(): SewerBossLevel {
  Actor.clear()
  Statistics.deepestFloor = 4
  Dungeon.depth = 4
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)
  if (Dungeon.hero === null) {
    const hero = new Hero()
    Dungeon.hero = hero
    HeroClasses.initHero('WARRIOR', hero)
    hero.live()
  }

  const level = Dungeon.newLevel() as SewerBossLevel
  Dungeon.switchLevel(level, level.entrance)
  return level
}

function goo(level: Level): Goo {
  return [...level.mobs].find((mob) => mob instanceof Goo) as Goo
}

/** Cells a hero could eventually cross, as in SewerLevel.test.ts. */
function walkable(): boolean[] {
  const w = new Array<boolean>(Level.LENGTH)
  for (let i = 0; i < Level.LENGTH; i++) {
    w[i] = (Level.passable[i] || Level.secret[i] || Level.avoid[i]) && !Level.pit[i]
  }
  return w
}

beforeAll(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

beforeEach(() => {
  Dungeon.hero = null
})

describe('SewerBossLevel generation', () => {
  it('is depth 5, with Goo alone in the boss room and the stairs down locked', () => {
    for (let n = 0; n < LEVELS; n++) {
      const level = bossFloor()

      expect(level).toBeInstanceOf(SewerBossLevel)
      expect(Dungeon.depth).toBe(5)
      expect(level.map[level.entrance]).toBe(Terrain.ENTRANCE)
      expect(level.map[level.exit]).toBe(Terrain.LOCKED_EXIT)
      // Goo, and the rat king when the floor found a room for him.
      const others = [...level.mobs].filter((mob) => !(mob instanceof Goo))
      expect(others.every((mob) => mob instanceof RatKing)).toBe(true)
      expect(level.mobs.size - others.length).toBe(1)
      expect(goo(level)).toBeInstanceOf(Goo)
      expect(goo(level).name).toBe('Goo')
      // No respawner: nothing else ever joins the fight.
      expect(level.respawner()).toBeNull()
    }
  })

  it('always lets the hero reach the boss', () => {
    for (let n = 0; n < LEVELS; n++) {
      const level = bossFloor()
      expect(PathFinder.find(level.entrance, goo(level).pos, walkable())).not.toBeNull()
    }
  })
})

describe('Goo', () => {
  it('floods the stairs up once it moves, and drains them when it dies', () => {
    const level = bossFloor()
    const entrance = level.entrance
    const boss = goo(level)

    boss.move(boss.pos)
    expect(level.entrance).toBe(0)
    expect(level.map[entrance]).toBe(Terrain.WATER_TILES)

    boss.die(null)
    expect(level.entrance).toBe(entrance)
    expect(level.map[entrance]).toBe(Terrain.ENTRANCE)
  })

  it('keeps the flooded stairs across a save', () => {
    const level = bossFloor()
    const entrance = level.entrance
    goo(level).move(goo(level).pos)

    Dungeon.saveLevel()
    const loaded = Dungeon.loadLevel('WARRIOR') as SewerBossLevel
    Dungeon.switchLevel(loaded, loaded.exit)

    expect(loaded.entrance).toBe(0)
    loaded.unseal()
    expect(loaded.entrance).toBe(entrance)
  })

  it('resists toxic gas and psionic blasts', () => {
    const boss = goo(bossFloor())
    const resisted = [...boss.resistances()].map((cl) => cl.name)
    expect(resisted).toContain('ToxicGas')
    expect(resisted).toContain('ScrollOfPsionicBlast')
  })
})

describe('ooze', () => {
  it('eats a point a turn, and washes off in water', () => {
    bossFloor()
    const hero = Dungeon.hero as Hero
    const ooze = Buff.affect(hero, Ooze) as Ooze
    const turn = (): void => {
      ;(ooze as unknown as { act(): boolean }).act()
    }

    hero.HP = hero.HT
    Level.water[hero.pos] = false
    turn()
    expect(hero.HP).toBe(hero.HT - 1)
    expect(hero.buff(Ooze)).not.toBeNull()

    Level.water[hero.pos] = true
    turn()
    expect(hero.buff(Ooze)).toBeNull()
  })
})
