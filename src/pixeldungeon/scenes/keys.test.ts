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

// Keyboard play: the key map, and the scene acting on it.

import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import '@/pixeldungeon/registry'

// Windows need textures; this stand-in records which bag it was opened on.
vi.mock('@/pixeldungeon/windows/WndMessages', () => ({ WndMessages: class WndMessages {} }))
vi.mock('@/pixeldungeon/windows/WndBag', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/pixeldungeon/windows/WndBag')>()
  class WndBag {
    constructor(public bag: unknown) {}
  }
  return { ...real, WndBag }
})
import { Key, Keys } from '@/watabou/input/Keys'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Statistics } from '@/pixeldungeon/Statistics'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { Level } from '@/pixeldungeon/levels/Level'
import { QuickSlot } from '@/pixeldungeon/ui/QuickSlot'
import { Toolbar } from '@/pixeldungeon/ui/Toolbar'
import { GameScene } from './GameScene'
import { bindLate } from '@/pixeldungeon/late'
import { KeyBindings } from './KeyBindings'

const W = Level.WIDTH
const letter = (c: string): number => Keys.LETTER_A + (c.charCodeAt(0) - 65)

function newGame(): Hero {
  Actor.clear()
  Dungeon.depth = 0
  Statistics.deepestFloor = 0
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)
  const hero = new Hero()
  Dungeon.hero = hero
  HeroClasses.initHero('WARRIOR', hero)
  const level = Dungeon.newLevel()
  Dungeon.switchLevel(level, level.entrance)
  Actor.occupyCell(hero)
  return hero
}

/** The scene's key listener, without building the scene (which needs a GL context). */
function press(code: number): void {
  const scene = new GameScene()
  ;(scene as unknown as { keyBindings: { onSignal(k: Key): void } }).keyBindings.onSignal(new Key(code, true))
}

beforeAll(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

describe('KeyBindings', () => {
  it('steps in eight directions from the arrows and the keypad, with Num Lock on or off', () => {
    const step = (code: number) => {
      const a = KeyBindings.actionOf(code)
      return a !== null && a.kind === 'step' ? a.offset : null
    }
    expect(step(Keys.DPAD_UP)).toBe(-W)
    expect(step(Keys.DPAD_DOWN)).toBe(W)
    expect(step(Keys.DPAD_LEFT)).toBe(-1)
    expect(step(Keys.DPAD_RIGHT)).toBe(1)
    expect(step(Keys.NUMPAD_0 + 8)).toBe(-W)
    expect(step(Keys.NUMPAD_0 + 7)).toBe(-W - 1)
    expect(step(Keys.NUMPAD_0 + 9)).toBe(-W + 1)
    expect(step(Keys.NUMPAD_0 + 1)).toBe(W - 1)
    expect(step(Keys.NUMPAD_0 + 3)).toBe(W + 1)
    expect(step(Keys.MOVE_HOME)).toBe(-W - 1)
    expect(step(Keys.PAGE_UP)).toBe(-W + 1)
    expect(step(Keys.MOVE_END)).toBe(W - 1)
    expect(step(Keys.PAGE_DOWN)).toBe(W + 1)
  })

  it('binds wait, rest, search, the pack, examine and the two quickslots', () => {
    const kind = (code: number) => KeyBindings.actionOf(code)?.kind ?? null
    for (const code of [Keys.SPACE, Keys.PERIOD, Keys.NUMPAD_0 + 5, Keys.NUMPAD_DOT]) {
      expect(kind(code)).toBe('wait')
    }
    expect(kind(letter('Z'))).toBe('rest')
    expect(kind(letter('S'))).toBe('search')
    expect(kind(letter('I'))).toBe('inventory')
    expect(kind(letter('X'))).toBe('examine')
    expect(kind(letter('L'))).toBe('messages')
    expect(KeyBindings.actionOf(Keys.DIGIT_0 + 1)).toEqual({ kind: 'quickslot', primary: true })
    expect(KeyBindings.actionOf(Keys.DIGIT_0 + 2)).toEqual({ kind: 'quickslot', primary: false })
    expect(kind(Keys.BACK)).toBeNull()
    expect(kind(letter('Q'))).toBeNull()
  })
})

describe('the scene, given a key', () => {
  it('steps the hero through the cell selector', () => {
    const hero = newGame()
    const handle = vi.spyOn(GameScene, 'handleCell').mockImplementation(() => {})
    press(Keys.DPAD_LEFT)
    expect(handle).toHaveBeenCalledWith(hero.pos - 1)
    press(Keys.NUMPAD_0 + 3)
    expect(handle).toHaveBeenCalledWith(hero.pos + W + 1)
  })

  it('waits, rests and searches, as the toolbar does, but only when the hero is ready', () => {
    const hero = newGame()
    hero.ready = true
    const rest = vi.spyOn(hero, 'rest').mockImplementation(() => {})
    const search = vi.spyOn(hero, 'search').mockImplementation(() => true)
    press(Keys.SPACE)
    expect(rest).toHaveBeenLastCalledWith(false)
    press(letter('Z'))
    expect(rest).toHaveBeenLastCalledWith(true)
    press(letter('S'))
    expect(search).toHaveBeenCalledWith(true)

    rest.mockClear()
    search.mockClear()
    hero.ready = false
    press(Keys.SPACE)
    press(letter('S'))
    expect(rest).not.toHaveBeenCalled()
    expect(search).not.toHaveBeenCalled()
  })

  it('opens the pack, examines, and uses a quickslot', () => {
    const hero = newGame()
    hero.ready = true
    const show = vi.spyOn(GameScene, 'show').mockImplementation(() => {})
    const examine = vi.spyOn(Toolbar, 'selectCellToExamine').mockImplementation(() => {})
    const use = vi.spyOn(QuickSlot, 'use').mockImplementation(() => {})
    press(letter('I'))
    expect((show.mock.calls[0][0] as unknown as { bag: unknown }).bag).toBe(hero.belongings.backpack)
    press(letter('X'))
    expect(examine).toHaveBeenCalled()
    press(Keys.DIGIT_0 + 2)
    expect(use).toHaveBeenCalledWith(false)
    press(letter('L'))
    expect(show.mock.calls.at(-1)![0].constructor.name).toBe('WndMessages')
  })

  it('leaves alone a key it does not bind, so Escape still reaches the scene', () => {
    newGame()
    const cancel = vi.spyOn(Keys.event, 'cancel')
    press(Keys.BACK)
    expect(cancel).not.toHaveBeenCalled()
    press(Keys.DPAD_UP)
    expect(cancel).toHaveBeenCalled()
  })
})

describe('back and menu in the dungeon, as upstream', () => {
  class FakeWndGame {}
  bindLate('WndGame', FakeWndGame as never)

  const scene = () =>
    new GameScene() as unknown as {
      onBackPressed(): void
      onMenuPressed(): void
      add(g: unknown): void
    }

  it('back cancels what is pending, or else opens the menu', () => {
    newGame()
    const s = scene()
    const add = vi.spyOn(s, 'add').mockImplementation(() => {})

    vi.spyOn(GameScene, 'cancel').mockReturnValueOnce(true)
    s.onBackPressed()
    expect(add).not.toHaveBeenCalled()

    vi.spyOn(GameScene, 'cancel').mockReturnValueOnce(false)
    s.onBackPressed()
    expect(add.mock.calls[0][0]).toBeInstanceOf(FakeWndGame)
  })

  it('the menu key opens the pack when the hero can act', () => {
    const hero = newGame()
    const select = vi.spyOn(GameScene, 'selectItem').mockImplementation(() => null as never)
    hero.ready = false
    scene().onMenuPressed()
    expect(select).not.toHaveBeenCalled()
    hero.ready = true
    scene().onMenuPressed()
    expect(select).toHaveBeenCalledWith(null, 'ALL', null)
  })
})
