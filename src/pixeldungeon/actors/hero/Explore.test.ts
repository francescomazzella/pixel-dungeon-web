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

// Auto-explore: where it goes next, and a floor explored for real.

import { beforeAll, describe, expect, it, vi } from 'vitest'
import '@/pixeldungeon/registry'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Statistics } from '@/pixeldungeon/Statistics'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { Level } from '@/pixeldungeon/levels/Level'
import { Game } from '@/watabou/noosa/Game'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Explore, type ExploreView } from './Explore'

const W = Level.WIDTH
const at = (x: number, y: number): number => x + y * W

/** A view from a picture: '.' known floor, '#' known wall, ' ' unknown, '*' an item. */
function view(rows: string[], x0 = 1, y0 = 1): ExploreView {
  const cells = new Map<number, string>()
  rows.forEach((row, y) => [...row].forEach((ch, x) => cells.set(at(x0 + x, y0 + y), ch)))
  return {
    known: (c) => (cells.get(c) ?? ' ') !== ' ',
    walkable: (c) => ['.', '*'].includes(cells.get(c) ?? ' '),
    item: (c) => cells.get(c) === '*',
  }
}

beforeAll(() => {
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
  vi.spyOn(console, 'log').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

describe('Explore.next', () => {
  it('goes to the nearest known cell beside unknown ground', () => {
    const v = view(['#######', '#.....  ', '#######'])
    expect(Explore.next(at(2, 2), v)).toBe(at(6, 2))
  })

  it('goes for an item in view before more ground', () => {
    const v = view(['#########', '#*......  ', '#########'])
    expect(Explore.next(at(7, 2), v)).toBe(at(2, 2))
  })

  it('is done when everything in reach is known', () => {
    const v = view(['#####', '#...#', '#####'])
    expect(Explore.next(at(2, 2), v)).toBe(-1)
  })

  it('does not walk off one row onto the next', () => {
    // Known floor runs to the right edge; the unknown cell just past it is on the next row's left.
    const v = view(['.'.repeat(W)], 0, 1)
    expect(Explore.next(at(W - 1, 1), v)).toBe(at(W - 1, 1) - 1)
  })
})

describe('exploring a floor', () => {
  it('walks the hero over the floor until nothing is left or something comes up', () => {
    Random.pushGenerator(12345)
    Actor.clear()
    Dungeon.depth = 0
    Statistics.deepestFloor = 0
    Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)
    const hero = new Hero()
    Dungeon.hero = hero
    HeroClasses.initHero('WARRIOR', hero)
    // Real sprites need textures: this one takes any call, and remembers
    // which animation the hero waits on so the loop below can end it.
    let pending: 'move' | 'operate' | 'attack' | null = null
    const sprite: object = new Proxy(
      {},
      {
        get: (_t, key) =>
          key === 'then'
            ? undefined
            : key === 'isMoving'
              ? false
              : () => {
                  if (key === 'move' || key === 'operate' || key === 'attack') pending = key
                  return false
                },
      },
    )
    hero.sprite = sprite as never
    const level = Dungeon.newLevel()
    Dungeon.switchLevel(level, level.entrance)
    // No monsters, so only the floor can stop him: the level sends new ones
    // in now and then, and they go too.
    const clear = (): void => {
      for (const m of [...level.mobs]) {
        level.mobs.delete(m)
        Actor.remove(m)
        Actor.freeCell(m.pos)
      }
    }
    clear()
    Actor.occupyCell(hero)
    Dungeon.observe()

    const known = (): number => level.visited.filter(Boolean).length
    const before = known()
    const said: string[] = []
    const listener = { onSignal: (t: string) => said.push(t) }
    GLog.update.add(listener)

    // A trap door leaves the floor: there is no scene to go to here.
    let fell = false
    vi.spyOn(Game, 'switchScene').mockImplementation(() => {
      fell = true
      Explore.stop()
    })

    Actor.process()
    Explore.start()
    expect(Explore.isActive()).toBe(true)
    for (let i = 0; i < 5000 && Explore.isActive(); i++) {
      clear()
      Explore.step()
      Actor.process()
      // The animation the hero waits on, over at once.
      while (pending !== null) {
        const done = pending as string
        pending = null
        if (done === 'move') hero.onMotionComplete()
        else if (done === 'operate') hero.onOperateComplete()
        else hero.onAttackComplete()
        Actor.process()
      }
    }
    GLog.update.remove(listener)
    Random.popGenerator()

    expect(Explore.isActive()).toBe(false)
    expect(known()).toBeGreaterThan(before * 3)
    const last = said.at(-1) ?? ''
    if (fell) {
      return // through a trap door he did not know of: as playing would
    }
    expect(last).toMatch(/nothing more to explore|you are hurt/)
    if (last.includes('nothing more')) {
      // Done means done: nothing known and walkable is left beside the unknown.
      expect(
        Explore.next(
          hero.pos,
          {
            known: (c) => level.visited[c] || level.mapped[c],
            walkable: (c) => Level.passable[c] && !Level.avoid[c] && (level.visited[c] || level.mapped[c]),
            item: () => false,
          },
          Explore.skipped(),
        ),
      ).toBe(-1)
    }
  }, 30_000)
})
