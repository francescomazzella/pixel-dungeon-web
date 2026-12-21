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

import { beforeEach, describe, expect, it, vi } from 'vitest'

// Windows cannot be laid out without GL. Both the imp's windows are swapped
// for recorders, so interact() runs for real; the real WndImp is fetched
// with importActual where its payment is under test.
const shown: { kind: string; text?: string }[] = []
vi.mock('@/pixeldungeon/windows/WndQuest', () => ({
  WndQuest: class {
    constructor(_npc: unknown, text: string) {
      shown.push({ kind: 'quest', text })
    }
  },
}))
vi.mock('@/pixeldungeon/windows/WndImp', () => ({
  WndImp: class {
    constructor() {
      shown.push({ kind: 'reward' })
    }
  },
}))

import '@/pixeldungeon/registry'
import { Bundle } from '@/watabou/utils/Bundle'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Journal } from '@/pixeldungeon/Journal'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Golem } from '@/pixeldungeon/actors/mobs/Golem'
import { Monk } from '@/pixeldungeon/actors/mobs/Monk'
import { DwarfToken } from '@/pixeldungeon/items/quest/DwarfToken'
import { Ring } from '@/pixeldungeon/items/rings/Ring'
import { CityLevel } from '@/pixeldungeon/levels/CityLevel'
import { LastShopLevel } from '@/pixeldungeon/levels/LastShopLevel'
import { Level } from '@/pixeldungeon/levels/Level'
import type { Room } from '@/pixeldungeon/levels/Room'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { Imp } from './Imp'

function newGame(depth: number): Hero {
  Actor.clear()
  Journal.reset()
  Imp.Quest.reset()
  shown.length = 0

  Dungeon.depth = depth
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)

  const hero = new Hero()
  Dungeon.hero = hero

  const level = new CityLevel()
  // Built as Dungeon.newLevel builds it, with no current level: Level.drop
  // would otherwise consult the previous floor's static pit map.
  Dungeon.level = null as unknown as Level
  level.create()
  Dungeon.level = level

  hero.pos = level.entrance
  Actor.add(hero)
  return hero
}

function impOnLevel(): Imp | undefined {
  return [...Dungeon.level.mobs].find((m) => m instanceof Imp) as Imp | undefined
}

/** Depth 19 rolls Random.Int(1), so the imp always appears there. */
function spawnImp(monks: boolean): Imp {
  for (let n = 0; n < 200; n++) {
    newGame(19)
    const imp = impOnLevel()
    if (imp !== undefined && Imp.Quest.alternative === monks) {
      return imp
    }
  }
  throw new Error('no imp in 200 games')
}

function journalHasImp(): boolean {
  return Journal.records.some((r) => r.feature === 'IMP')
}

function giveTokens(hero: Hero, n: number): DwarfToken {
  const tokens = new DwarfToken()
  tokens.setQuantity(n)
  tokens.collect(hero.belongings.backpack)
  return tokens
}

/**
 * Kills the mob on an empty patch of bare floor and says whether it left a
 * token. Empty, or a token from an earlier kill on the same cell would count;
 * bare, so that no chasm swallows the drop.
 */
function dies(mob: Monk | Golem): boolean {
  // Found by one scan, not by retrying random cells: plain floor can be
  // scarce on a city floor, and retrying until one turned up was slow
  // enough to time the test out.
  const free: number[] = []
  for (let c = 0; c < Level.LENGTH; c++) {
    if (Dungeon.level.map[c] === Terrain.EMPTY && Dungeon.level.heaps.get(c) === null) {
      free.push(c)
    }
  }
  mob.pos = free[Math.floor(Math.random() * free.length)] as number
  mob.die(null)
  return Dungeon.level.heaps.get(mob.pos)?.items.some((i) => i instanceof DwarfToken) ?? false
}

describe('the ambitious imp', () => {
  it('is never on the first floor of the city', () => {
    for (let n = 0; n < 30; n++) {
      newGame(16)
      expect(impOnLevel()).toBeUndefined()
    }
  })

  it('always appears on the fourth, off any heap, with a cursed ring raised by two', () => {
    for (let n = 0; n < 20; n++) {
      newGame(19)
      const imp = impOnLevel()
      expect(imp).toBeDefined()
      expect(Dungeon.level.heaps.get(imp?.pos ?? -1)).toBeNull()

      const ring = Imp.Quest.reward
      expect(ring).toBeInstanceOf(Ring)
      // Picked uncursed, raised, and only then cursed: it shows as cursed
      // until identified, yet is really a good ring.
      expect(ring?.cursed).toBe(true)
      expect(ring?.getLevel()).toBeGreaterThanOrEqual(2)
    }
  })

  it('cannot be hurt', () => {
    const imp = spawnImp(false)
    imp.damage(1000, null)
    expect(imp.HP).toBe(1)
  })

  it('calls out each time he comes into view, until he has been heard', () => {
    const imp = spawnImp(false)
    const yell = vi.spyOn(imp, 'yell')
    const act = () => (imp as unknown as { act(): boolean }).act()

    Dungeon.visible[imp.pos] = true
    act()
    act()
    expect(yell).toHaveBeenCalledTimes(1)
    expect(yell).toHaveBeenLastCalledWith(`Psst, ${(Dungeon.hero as Hero).className()}!`)

    // Out of sight and back: he calls again.
    Dungeon.visible[imp.pos] = false
    act()
    Dungeon.visible[imp.pos] = true
    act()
    expect(yell).toHaveBeenCalledTimes(2)

    // Once given the quest, he keeps quiet.
    Imp.Quest.given = true
    Dungeon.visible[imp.pos] = false
    act()
    Dungeon.visible[imp.pos] = true
    act()
    expect(yell).toHaveBeenCalledTimes(2)
  })
})

describe('the quest', () => {
  it('is given on first asking', () => {
    const imp = spawnImp(false)
    imp.interact()
    expect(shown.at(-1)?.text).toContain('_golems_')
    expect(Imp.Quest.given).toBe(true)
    expect(journalHasImp()).toBe(true)
  })

  it('counts only kills of the kind he asked for, and only once asked', () => {
    newGame(19)
    Imp.Quest.spawned = true
    Imp.Quest.alternative = true // monks

    Imp.Quest.given = false
    expect(dies(new Monk())).toBe(false)

    Imp.Quest.given = true
    expect(dies(new Monk())).toBe(true)
    expect(dies(new Golem())).toBe(false)

    Imp.Quest.alternative = false // golems
    expect(dies(new Golem())).toBe(true)
    expect(dies(new Monk())).toBe(false)

    Imp.Quest.completed = true
    expect(dies(new Golem())).toBe(false)
  })

  it('pays out at six tokens for golems', () => {
    const imp = spawnImp(false)
    const hero = Dungeon.hero as Hero
    imp.interact()

    const tokens = giveTokens(hero, 5)
    imp.interact()
    expect(shown.at(-1)).toEqual({ kind: 'quest', text: 'How is your golem safari going?' })

    tokens.setQuantity(6)
    imp.interact()
    expect(shown.at(-1)?.kind).toBe('reward')
  })

  it('wants eight for monks', () => {
    const imp = spawnImp(true)
    const hero = Dungeon.hero as Hero
    imp.interact()

    const tokens = giveTokens(hero, 7)
    imp.interact()
    expect(shown.at(-1)?.text).toContain('kung-fu')

    tokens.setQuantity(8)
    imp.interact()
    expect(shown.at(-1)?.kind).toBe('reward')
  })

  it('takes the tokens, gives the ring identified, and leaves', async () => {
    const { WndImp } = await vi.importActual<typeof import('@/pixeldungeon/windows/WndImp')>(
      '@/pixeldungeon/windows/WndImp',
    )
    const imp = spawnImp(false)
    const hero = Dungeon.hero as Hero
    imp.interact()
    const tokens = giveTokens(hero, 6)
    const ring = Imp.Quest.reward as Ring

    // Built without its constructor, which needs GL to lay out.
    const wnd = Object.create(WndImp.prototype) as InstanceType<typeof WndImp>
    // hide() tears down a window that was never built; it is the UI half.
    ;(wnd as unknown as { hide(): void }).hide = () => {}
    ;(wnd as unknown as { takeReward(i: Imp, t: DwarfToken, r: Ring): void }).takeReward(imp, tokens, ring)

    expect(hero.belongings.getItem(DwarfToken)).toBeNull()
    expect(hero.belongings.backpack.items).toContain(ring)
    expect(ring.isIdentified()).toBe(true)
    expect(Dungeon.level.mobs.has(imp)).toBe(false)
    expect(Imp.Quest.isCompleted()).toBe(true)
    expect(Imp.Quest.reward).toBeNull()
    expect(journalHasImp()).toBe(false)
  })

  it('round-trips through a save', () => {
    spawnImp(true)
    Imp.Quest.given = true
    const ring = Imp.Quest.reward?.getName()

    const bundle = new Bundle()
    Imp.Quest.storeInBundle(bundle)
    Imp.Quest.reset()
    Imp.Quest.restoreFromBundle(Bundle.read(Bundle.write(bundle)) as Bundle)

    expect(Imp.Quest.spawned).toBe(true)
    expect(Imp.Quest.alternative).toBe(true)
    expect(Imp.Quest.given).toBe(true)
    expect(Imp.Quest.reward?.getName()).toBe(ring)
  })

  it('is left as it was by a save with no quest in it, as upstream', () => {
    spawnImp(false)
    Imp.Quest.given = true

    // Upstream's restore has no else-reset, unlike the other three quests.
    Imp.Quest.restoreFromBundle(new Bundle())
    expect(Imp.Quest.spawned).toBe(true)
    expect(Imp.Quest.given).toBe(true)
  })
})

describe('the shop floor below', () => {
  function shopFloor(): LastShopLevel {
    Actor.clear()
    Dungeon.depth = 21
    const level = new LastShopLevel()
    // Built as Dungeon.newLevel builds it, with no current level: Level.drop
    // would otherwise consult the previous floor's static pit map.
    Dungeon.level = null as unknown as Level
    level.create()
    Dungeon.level = level
    return level
  }

  function signs(level: LastShopLevel): number {
    return level.map.filter((t) => t === Terrain.SIGN).length
  }

  it('has no shop and no sign until the quest is done', () => {
    Imp.Quest.completed = false
    const level = shopFloor()
    const rooms = [...(level as unknown as { rooms: Iterable<Room> }).rooms]
    expect(rooms.some((r) => r.type === 'SHOP')).toBe(false)
    expect(signs(level)).toBe(0)
  })

  it('never puts the sign on the stairs', () => {
    Imp.Quest.completed = true
    const level = shopFloor()
    const decorate = () => (level as unknown as { decorate(): void }).decorate()

    // Each pass signs another cell of the entrance room; one on the stairs
    // would surely turn up within these if it were allowed.
    for (let n = 0; n < 200; n++) {
      decorate()
      expect(level.map[level.entrance]).toBe(Terrain.ENTRANCE)
    }
  })

  it('opens the shop and signs the entrance room once it is', () => {
    Imp.Quest.completed = true
    const level = shopFloor()
    const rooms = [...(level as unknown as { rooms: Iterable<Room> }).rooms]
    expect(rooms.some((r) => r.type === 'SHOP')).toBe(true)

    expect(signs(level)).toBe(1)
    const sign = level.map.indexOf(Terrain.SIGN)
    const entranceRoom = (level as unknown as { roomEntrance: Room }).roomEntrance
    expect(entranceRoom.insideCell(sign)).toBe(true)
    expect(sign).not.toBe(level.entrance)
  })
})

beforeEach(() => {
  Imp.Quest.reset()
  Imp.Quest.given = false
  Imp.Quest.completed = false
})
