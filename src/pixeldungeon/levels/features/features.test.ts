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

// Signs, the dead end below the last floor, and the chasm's warning.

import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import '@/pixeldungeon/registry'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Statistics } from '@/pixeldungeon/Statistics'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { Eye } from '@/pixeldungeon/actors/mobs/Eye'
import { Bestiary } from '@/pixeldungeon/actors/mobs/Bestiary'
import { bindLate } from '@/pixeldungeon/late'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { DeadEndLevel } from '../DeadEndLevel'
import { Level } from '../Level'
import { Terrain } from '../Terrain'
import { Chasm } from './Chasm'
import { Sign } from './Sign'

/** Windows cannot be built headlessly; these stand-ins record what they were given. */
class FakeMessage {
  constructor(public text: string) {}
}
class FakeOptions {
  public args: unknown[]
  constructor(...args: unknown[]) {
    this.args = args
  }
  protected onSelect(_index: number): void {}
  public select(index: number): void {
    this.onSelect(index)
  }
}
bindLate('WndMessage', FakeMessage as never)
bindLate('WndOptions', FakeOptions as never)

function newGame(depth: number): Hero {
  Actor.clear()
  Dungeon.depth = depth - 1
  Statistics.deepestFloor = depth - 1
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)
  const hero = new Hero()
  Dungeon.hero = hero
  HeroClasses.initHero('WARRIOR', hero)
  const level = Dungeon.newLevel()
  Dungeon.switchLevel(level, level.entrance)
  return hero
}

function shown(): unknown[] {
  return (GameScene.show as unknown as { mock: { calls: unknown[][] } }).mock.calls.map((c) => c[0])
}

beforeAll(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

describe('Sign', () => {
  it('gives the tip for its depth', () => {
    newGame(5)
    vi.spyOn(GameScene, 'show').mockImplementation(() => {})
    Sign.read(Dungeon.level.entrance)
    expect(shown()).toEqual([new FakeMessage('Beware of Goo!')])
  })

  it('past the last tip, bursts into flames', () => {
    newGame(22)
    const cell = Dungeon.level.entrance + 1
    Dungeon.level.map[cell] = Terrain.SIGN
    vi.spyOn(GameScene, 'show').mockImplementation(() => {})
    const warn = vi.spyOn(GLog, 'w').mockImplementation(() => {})
    const destroy = vi.spyOn(Dungeon.level, 'destroy')
    Sign.read(cell)
    expect(shown()).toEqual([])
    expect(destroy).toHaveBeenCalledWith(cell)
    expect(warn).toHaveBeenCalledWith('As you try to read the sign it bursts into greenish flames.')
  })

  it('in the dead end, asks what the hero is doing there', () => {
    newGame(27)
    expect(Dungeon.level).toBeInstanceOf(DeadEndLevel)
    vi.spyOn(GameScene, 'show').mockImplementation(() => {})
    Sign.read(Dungeon.level.entrance)
    expect(shown()).toEqual([new FakeMessage('What are you doing here?!')])
  })

  it('is read when the hero stops on it', () => {
    const hero = newGame(1)
    const read = vi.spyOn(Sign, 'read').mockImplementation(() => {})
    // Off the entrance: a tap there means the stairs up.
    const cell = Level.NEIGHBOURS4.map((d) => hero.pos + d).find((c) => Level.passable[c]) as number
    Actor.freeCell(hero.pos)
    hero.pos = cell
    Actor.occupyCell(hero)
    Dungeon.level.map[cell] = Terrain.SIGN
    hero.handle(cell)
    expect(read).toHaveBeenCalledWith(cell)
  })
})

describe('DeadEndLevel', () => {
  it('is below depth 26: a moated room with the stairs up and a sign, and nothing else', () => {
    newGame(27)
    const level = Dungeon.level
    expect(level).toBeInstanceOf(DeadEndLevel)
    // The record does not count the dead end.
    expect(Statistics.deepestFloor).toBe(26)

    expect(level.map[level.entrance]).toBe(Terrain.ENTRANCE)
    expect(level.exit).toBe(-1)
    expect(level.map[3 * (Level.WIDTH + 1)]).toBe(Terrain.SIGN)
    for (let i = 1; i <= 5; i++) {
      for (const c of [Level.WIDTH + i, Level.WIDTH * 5 + i, Level.WIDTH * i + 1, Level.WIDTH * i + 5]) {
        if (c !== level.entrance) {
          // Level.create redraws water by its shore, so ask the flag.
          expect(Level.water[c]).toBe(true)
        }
      }
    }
    expect(level.mobs.size).toBe(0)
    expect(level.heaps.size()).toBe(0)
    expect(level.randomRespawnCell()).toBe(-1)
  })

  it('past depth 25, the bestiary sends evil eyes', () => {
    for (let i = 0; i < 5; i++) {
      expect(Bestiary.mob(27)).toBeInstanceOf(Eye)
    }
  })
})

describe('the chasm', () => {
  it('asks before the hero steps in, and a yes lets him through', () => {
    const hero = newGame(1)
    Chasm.jumpConfirmed = false
    vi.spyOn(GameScene, 'show').mockImplementation(() => {})
    const resume = vi.spyOn(hero, 'resume').mockImplementation(() => {})

    Chasm.heroJump(hero)
    const [wnd] = shown() as FakeOptions[]
    expect(wnd.args).toEqual([
      'Chasm',
      'Do you really want to jump into the chasm? You can probably die.',
      "Yes, I know what I'm doing",
      'No, I changed my mind',
    ])

    wnd.select(1)
    expect(Chasm.jumpConfirmed).toBe(false)
    expect(resume).not.toHaveBeenCalled()

    wnd.select(0)
    expect(Chasm.jumpConfirmed).toBe(true)
    expect(resume).toHaveBeenCalled()
    Chasm.jumpConfirmed = false
  })

  it('a hero walking into a chasm stops and is asked', () => {
    const hero = newGame(1)
    Chasm.jumpConfirmed = false
    let pit = -1
    for (const d of Level.NEIGHBOURS4) {
      const c = hero.pos + d
      if (Level.passable[c] && Actor.findChar(c) === null) {
        pit = c
        break
      }
    }
    Dungeon.level.map[pit] = Terrain.CHASM
    Level.set(pit, Terrain.CHASM)
    const jump = vi.spyOn(Chasm, 'heroJump').mockImplementation(() => {})
    const getCloser = (hero as unknown as { getCloser(t: number): boolean }).getCloser.bind(hero)
    expect(getCloser(pit)).toBe(false)
    expect(jump).toHaveBeenCalledWith(hero)
    expect(hero.pos).not.toBe(pit)
  })
})
