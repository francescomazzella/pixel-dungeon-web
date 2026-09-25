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
import { Bundle } from '@/watabou/utils/Bundle'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Statistics } from '@/pixeldungeon/Statistics'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { Food } from '@/pixeldungeon/items/food/Food'
import { Level } from '@/pixeldungeon/levels/Level'
import type { Mob } from './Mob'
import { Skeleton } from './Skeleton'
import { Swarm } from './Swarm'
import { Thief } from './Thief'

function newGame(): Hero {
  Actor.clear()
  Statistics.deepestFloor = 0
  Dungeon.depth = 0
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)
  const hero = new Hero()
  Dungeon.hero = hero
  HeroClasses.initHero('WARRIOR', hero)
  hero.live()

  const level = Dungeon.newLevel()
  level.mobs.clear()
  Dungeon.switchLevel(level, level.entrance)
  Actor.occupyCell(hero)
  return hero
}

/** A free cell next to the hero, where `mob` is put and made to stand. */
function beside<T extends Mob>(hero: Hero, mob: T): T {
  mob.pos = Level.NEIGHBOURS8.map((d) => hero.pos + d).find(
    (c) => Level.passable[c] && Actor.findChar(c) === null,
  ) as number
  Dungeon.level.mobs.add(mob)
  Actor.add(mob)
  Actor.occupyCell(mob)
  return mob
}

beforeAll(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

beforeEach(() => {
  Dungeon.hero = null
})

describe('a swarm of flies', () => {
  it('splits off a new swarm when struck, sharing what health is left', () => {
    const hero = newGame()
    const swarm = beside(hero, new Swarm())

    // Upstream's defenseProc runs before the damage is dealt.
    swarm.defenseProc(hero, 10)

    const swarms = [...Dungeon.level.mobs].filter((mob) => mob instanceof Swarm) as Swarm[]
    expect(swarms.length).toBe(2)
    const clone = swarms.find((s) => s !== swarm) as Swarm
    expect(clone.generation).toBe(1)
    expect(clone.HP).toBe(35)
    expect(swarm.HP).toBe(80 - 35)
  })
})

describe('a skeleton', () => {
  it('bursts when it dies, hurting what stands next to it', () => {
    const hero = newGame()
    hero.HT = hero.HP = 1000
    const skeleton = beside(hero, new Skeleton())

    // Several deaths, since the burst can roll zero past armour.
    let hurt = false
    for (let i = 0; i < 20 && !hurt; i++) {
      const before = hero.HP
      const bones = i === 0 ? skeleton : beside(hero, new Skeleton())
      bones.die(null)
      hurt = hero.HP < before
    }
    expect(hurt).toBe(true)
  })
})

describe('a thief', () => {
  it('steals from the pack and runs, then gives it back when it dies', () => {
    const hero = newGame()
    const thief = beside(hero, new Thief())

    hero.belongings.backpack.items.length = 0
    const food = new Food()
    food.collect(hero.belongings.backpack)

    thief.attackProc(hero, 1)

    expect(thief.item).toBe(food)
    expect(hero.belongings.backpack.items).not.toContain(food)
    expect(thief.state).toBe(thief.FLEEING)

    thief.die(null)
    expect(Dungeon.level.heaps.get(thief.pos)?.items).toContain(food)
  })

  it('keeps what it stole across a save', () => {
    const thief = new Thief()
    thief.item = new Food()

    const bundle = new Bundle()
    thief.storeInBundle(bundle)
    const back = new Thief()
    back.restoreFromBundle(bundle)

    expect(back.item).toBeInstanceOf(Food)
  })
})
