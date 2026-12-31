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

import { Random } from '@/watabou/utils/Random'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import '@/pixeldungeon/registry'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Bundle } from '@/watabou/utils/Bundle'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { Journal } from '@/pixeldungeon/Journal'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { CursePersonification } from '@/pixeldungeon/actors/mobs/CursePersonification'
import { FetidRat } from '@/pixeldungeon/actors/mobs/FetidRat'
import { Rat } from '@/pixeldungeon/actors/mobs/Rat'
import { DriedRose } from '@/pixeldungeon/items/quest/DriedRose'
import { RatSkull } from '@/pixeldungeon/items/quest/RatSkull'
import { Level } from '@/pixeldungeon/levels/Level'
import { SewerLevel } from '@/pixeldungeon/levels/SewerLevel'
import { WndSadGhost } from '@/pixeldungeon/windows/WndSadGhost'
import { Ghost } from './Ghost'

type QuestType = 'ROSE' | 'RAT' | 'CURSE'

beforeAll(() => {
  // The ghost loads his sound as he is made; there is no audio under test.
  vi.spyOn(Sample.INSTANCE, 'load').mockImplementation(() => {})
})

function newGame(depth: number): Hero {
  Actor.clear()
  Journal.reset()
  Ghost.Quest.reset()

  Dungeon.depth = depth
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)

  const hero = new Hero()
  Dungeon.hero = hero

  const level = new SewerLevel()
  // Built as Dungeon.newLevel builds it, with no current level: Level.drop
  // would otherwise consult the previous floor's static pit map.
  Dungeon.level = null as unknown as Level
  level.create()
  Dungeon.level = level

  hero.pos = level.entrance
  Actor.add(hero)
  return hero
}

/** Reads the quest's type the way the save file does, through the public API. */
function questType(): string {
  const bundle = new Bundle()
  Ghost.Quest.storeInBundle(bundle)
  return bundle.getBundle('sadGhost').getString('type')
}

function ghostOnLevel(): Ghost | undefined {
  return [...Dungeon.level.mobs].find((m) => m instanceof Ghost) as Ghost | undefined
}

/** Spawns a ghost on depth 4 -- where spawning is certain -- with the wanted quest. */
function spawnGhost(type: QuestType): Ghost {
  for (let n = 0; n < 200; n++) {
    newGame(4)
    // Depth 4 rolls Random.Int(1), so the level's own createMobs has already
    // put a ghost down; reroll the whole game until it carries the quest wanted.
    if (questType() === type) {
      const ghost = ghostOnLevel()
      if (ghost !== undefined) {
        return ghost
      }
    }
  }
  throw new Error(`no ${type} ghost in 200 games`)
}

/** `clean`: on a plain, empty cell, where a dropped rose stays on top. */
function killSewerRat(clean = false): void {
  const rat = new Rat()
  rat.pos = clean ? cleanCell() : Dungeon.level.randomRespawnCell()
  rat.die(null)
}

/**
 * A plain, empty cell, with nothing on it: a rose dropped on another heap or
 * into a chasm would hide from the checks (PORTING.md, random floors in
 * tests). Drawn from the whole floor: \`randomRespawnCell\` only picks from
 * standard rooms, and on some sewer floors those hold no plain cell free of
 * the earlier kills' drops, so waiting for it to give one could spin forever.
 */
function cleanCell(): number {
  const level = Dungeon.level
  const cells: number[] = []
  for (let c = 0; c < Level.LENGTH; c++) {
    if (level.map[c] === Terrain.EMPTY && level.heaps.get(c) == null && Actor.findChar(c) === null) {
      cells.push(c)
    }
  }
  if (cells.length === 0) {
    throw new Error('no plain, empty cell left on this floor')
  }
  return Random.element(cells)
}

describe('the sad ghost', () => {
  beforeEach(() => {
    Ghost.Quest.reset()
  })

  it('never haunts the first floor', () => {
    for (let n = 0; n < 30; n++) {
      newGame(1)
      expect(ghostOnLevel()).toBeUndefined()
    }
  })

  it('always haunts the fourth floor, if nothing has spawned him yet', () => {
    newGame(4)
    const ghost = ghostOnLevel()
    expect(ghost).toBeDefined()
    expect(['ROSE', 'RAT', 'CURSE']).toContain(questType())
    // His rewards are rolled with him, and already known.
    expect(Ghost.Quest.weapon?.isIdentified()).toBe(true)
    expect(Ghost.Quest.armor?.isIdentified()).toBe(true)
  })

  it('appears once a game, not once a floor', () => {
    newGame(4)
    // A second sewer floor, generated without a reset, must not get another.
    const level = new SewerLevel()
    // Built as Dungeon.newLevel builds it, with no current level: Level.drop
    // would otherwise consult the previous floor's static pit map.
    Dungeon.level = null as unknown as Level
    level.create()
    Dungeon.level = level
    expect(ghostOnLevel()).toBeUndefined()
  })

  it('cannot be hurt', () => {
    const ghost = spawnGhost('ROSE')
    ghost.damage(1000, null)
    expect(ghost.HP).toBe(1)
    expect(ghost.isAlive()).toBe(true)
  })

  it('round-trips the quest through a save', () => {
    spawnGhost('ROSE')
    const weapon = Ghost.Quest.weapon?.getName()

    const bundle = new Bundle()
    Ghost.Quest.storeInBundle(bundle)
    Ghost.Quest.reset()
    expect(Ghost.Quest.weapon).toBeNull()

    Ghost.Quest.restoreFromBundle(Bundle.read(Bundle.write(bundle)) as Bundle)
    expect(questType()).toBe('ROSE')
    expect(Ghost.Quest.weapon?.getName()).toBe(weapon)
  })

  it('maps the old boolean save field onto the rat or the rose', () => {
    // Saves from before the curse quest stored "alternative" and no valid type.
    const node = new Bundle()
    node.put('spawned', true)
    node.put('type', 'ILLEGAL')
    node.put('alternative', true)
    const bundle = new Bundle()
    bundle.put('sadGhost', node)

    Ghost.Quest.restoreFromBundle(bundle)
    expect(questType()).toBe('RAT')
  })
})

describe('the rose quest', () => {
  it('drops the rose from one of the next eight kills, once it is asked for', () => {
    spawnGhost('ROSE')

    // Before he has asked, kills do nothing.
    for (let n = 0; n < 20; n++) killSewerRat()
    expect(Dungeon.level.heaps.values().some((h) => h.peek() instanceof DriedRose)).toBe(false)

    Ghost.Quest.setGiven()
    for (let n = 0; n < 8; n++) killSewerRat(true)

    const roses = Dungeon.level.heaps.values().filter((h) => h.peek() instanceof DriedRose)
    // left2kill counts down to one, and Random.Int(1) is always 0: by the
    // eighth kill the rose has certainly dropped, and only once.
    expect(roses.length).toBe(1)
  })

  it('spreads the drop evenly over those eight kills', () => {
    // Random.Int(left2kill) with left2kill counting down from 8 makes each of
    // the eight kills equally likely to be the one: 1/8, 1/7 of the rest, ...
    spawnGhost('ROSE')

    const TRIALS = 400
    const dropAt = new Array<number>(9).fill(0)
    for (let t = 0; t < TRIALS; t++) {
      // A fresh, given rose quest on this floor, built as a save would hold it.
      const node = new Bundle()
      node.put('spawned', true)
      node.put('type', 'ROSE')
      node.put('left2kill', 8)
      node.put('given', true)
      node.put('depth', Dungeon.depth)
      node.put('processed', false)
      const bundle = new Bundle()
      bundle.put('sadGhost', node)
      Ghost.Quest.restoreFromBundle(bundle)

      for (let kill = 1; kill <= 8; kill++) {
        killSewerRat()
        // Roses from earlier trials pile into the same heaps, so watch the
        // quest's own flag rather than counting heaps.
        const saved = new Bundle()
        Ghost.Quest.storeInBundle(saved)
        if (saved.getBundle('sadGhost').getBoolean('processed')) {
          dropAt[kill]++
          break
        }
      }
    }

    // About 50 a kill. Every kill gets some, and the first gets nowhere near all.
    for (let kill = 1; kill <= 8; kill++) {
      expect(dropAt[kill]).toBeGreaterThan(20)
      expect(dropAt[kill]).toBeLessThan(90)
    }
  })

  it('does not count kills on another floor', () => {
    spawnGhost('ROSE')
    Ghost.Quest.setGiven()
    Dungeon.depth = 3
    for (let n = 0; n < 20; n++) killSewerRat()
    expect(Dungeon.level.heaps.values().some((h) => h.peek() instanceof DriedRose)).toBe(false)
  })
})

describe('the rat quest', () => {
  it('sends the fetid rat after the first kill, and the rat leaves its skull', () => {
    spawnGhost('RAT')
    Ghost.Quest.setGiven()

    killSewerRat()
    const fetid = [...Dungeon.level.mobs].find((m) => m instanceof FetidRat)
    expect(fetid).toBeDefined()

    // And only one: the quest is processed.
    killSewerRat()
    expect([...Dungeon.level.mobs].filter((m) => m instanceof FetidRat).length).toBe(1)

    fetid?.die(null)
    const skull = Dungeon.level.heaps.get(fetid?.pos ?? -1)?.peek()
    expect(skull).toBeInstanceOf(RatSkull)
  })
})

describe('the curse quest', () => {
  it('turns back into the ghost when the curse is killed', () => {
    const ghost = spawnGhost('CURSE')
    Ghost.Quest.setGiven()

    const curse = new CursePersonification()
    Ghost.replace(ghost, curse)
    expect(Dungeon.level.mobs.has(curse)).toBe(true)
    expect(Dungeon.level.mobs.has(ghost)).toBe(false)

    curse.die(null)
    const freed = ghostOnLevel()
    expect(freed).toBeDefined()
    expect(freed?.pos).toBe(curse.pos)
    expect(Dungeon.level.mobs.has(curse)).toBe(false)
  })

  it('mends a point a turn', () => {
    newGame(4)
    const curse = new CursePersonification()
    curse.pos = Dungeon.level.randomRespawnCell()
    curse.HP = 5
    // act() heals before the mob's own turn; calling it once is enough here.
    ;(curse as unknown as { act(): boolean }).act()
    expect(curse.HP).toBe(6)
  })
})

describe('the reward', () => {
  it('takes the quest item and gives the chosen one, and the ghost is laid to rest', () => {
    const ghost = spawnGhost('ROSE')
    const hero = Dungeon.hero as Hero
    Ghost.Quest.setGiven()

    const rose = new DriedRose()
    rose.collect(hero.belongings.backpack)
    const armor = Ghost.Quest.armor

    // A window cannot be laid out without GL, so this builds one without
    // running its constructor and drives the choice directly: what is under
    // test is what choosing does, not how the window looks.
    const wnd = Object.create(WndSadGhost.prototype) as WndSadGhost
    Object.assign(wnd, { ghost, questItem: rose })
    ;(wnd as unknown as { onSelect(i: number): void }).onSelect(1)

    expect(hero.belongings.getItem(DriedRose)).toBeNull()
    expect(hero.belongings.backpack.items).toContain(armor)
    expect(ghost.isAlive()).toBe(false)
    // complete() clears the rewards, so they cannot be claimed twice.
    expect(Ghost.Quest.weapon).toBeNull()
    expect(Ghost.Quest.armor).toBeNull()
  })
})
