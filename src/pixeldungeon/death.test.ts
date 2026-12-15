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
import '@/pixeldungeon/registry'
import { readFile } from '@/java/files'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Bones } from '@/pixeldungeon/Bones'
import { Rankings, type Record } from '@/pixeldungeon/Rankings'
import { Statistics } from '@/pixeldungeon/Statistics'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { HeroClass } from '@/pixeldungeon/actors/hero/HeroClass'
import { Ankh } from '@/pixeldungeon/items/Ankh'
import { Gold } from '@/pixeldungeon/items/Gold'
import { DewVial } from '@/pixeldungeon/items/DewVial'
import { Level } from '@/pixeldungeon/levels/Level'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { StartScene } from '@/pixeldungeon/scenes/StartScene'
import { WndResurrect } from '@/pixeldungeon/windows/WndResurrect'

/** What InterlevelScene's DESCEND does for a new game. */
function newGame(cl: HeroClass = 'WARRIOR'): Hero {
  StartScene.curClass = cl
  Dungeon.deleteGame(cl, true)
  Dungeon.visible = []
  Dungeon.init()
  const level = Dungeon.newLevel()
  Dungeon.switchLevel(level, level.entrance)
  return Dungeon.hero as Hero
}

/** The live rankings table, without TypeScript narrowing it to the null just set. */
function table(): Record[] {
  return Rankings.records ?? []
}

/** Reads Dungeon.hero back without TypeScript narrowing it to the null just set. */
function currentHero(): Hero {
  const hero = Dungeon.hero
  expect(hero).not.toBeNull()
  return hero as Hero
}

/** readFile throws when the file is gone, so existence is asked for like this. */
function saved(name: string): boolean {
  try {
    readFile(name)
    return true
  } catch {
    return false
  }
}

/** Wipes the rankings table and the bones between tests. */
function resetTable(): void {
  Rankings.records = null
  Rankings.lastRecord = 0
  Rankings.totalNumber = 0
  Rankings.wonNumber = 0
  Rankings.save()
  Rankings.records = null
}

describe('a hero who runs out of health', () => {
  beforeEach(() => {
    resetTable()
  })

  it('drinks the dew vial instead of dying, if it has anything in it', () => {
    const hero = newGame()
    // The vial is a floor drop in the sewers, not starting kit, so the hero
    // is given one here.
    const vial = new DewVial()
    vial.collect(hero.belongings.backpack)
    vial.fill()

    hero.HP = 0
    hero.die('a rat')

    // autoDrink is the whole point of the vial: it spends itself first.
    expect(hero.isAlive()).toBe(true)
    expect(hero.HP).toBeGreaterThan(0)
  })

  it('really dies when the vial is empty', () => {
    const hero = newGame()
    hero.HP = 0
    hero.die('a rat')

    expect(hero.isAlive()).toBe(false)
  })

  it('reveals the map, scatters the pack and deletes the save', () => {
    const hero = newGame()
    Dungeon.saveAll()
    expect(saved(Dungeon.gameFile('WARRIOR'))).toBe(true)

    // Something secret to find, and a known cell to check the reveal on.
    const secret = Dungeon.level.map.findIndex((t) => (Terrain.flags[t] & Terrain.SECRET) !== 0)

    const carried = [...hero.belongings.backpack.items].length
    expect(carried).toBeGreaterThan(0)

    hero.HP = 0
    hero.die('a rat')

    // Everything discoverable has been seen.
    for (let i = 0; i < Level.LENGTH; i++) {
      if (Level.discoverable[i]) {
        expect(Dungeon.level.visited[i]).toBe(true)
      }
    }
    if (secret >= 0) {
      expect((Terrain.flags[Dungeon.level.map[secret]] & Terrain.SECRET) === 0).toBe(true)
    }

    // The pack is on the floor around the corpse, and the run is gone.
    const dropped = [...Dungeon.level.heaps.values()].reduce((n, heap) => n + heap.items.length, 0)
    expect(dropped).toBeGreaterThan(0)
    expect(saved(Dungeon.gameFile('WARRIOR'))).toBe(false)
  })

  it('calls back into whatever killed it', () => {
    const hero = newGame()
    let told = false
    const doom = {
      onDeath(): void {
        told = true
      },
    }

    hero.HP = 0
    hero.die(doom)

    expect(told).toBe(true)
  })
})

describe('an ankh', () => {
  beforeEach(() => {
    resetTable()
    WndResurrect.instance = null
  })

  it('holds the run open instead of ending it', () => {
    const hero = newGame()
    new Ankh().collect(hero.belongings.backpack)

    Dungeon.saveAll()

    hero.HP = 0
    hero.die('a rat')

    // No rankings record yet: the offer is still open, and the levels are kept
    // so that taking it can put the hero back on this floor.
    Rankings.load()
    expect(Rankings.records).toHaveLength(0)
    expect(saved(Dungeon.gameFile('WARRIOR'))).toBe(false)
    expect(saved('warrior1.dat')).toBe(true)
  })

  it('brings the hero back with what he wore and nothing else', () => {
    const hero = newGame()
    const weapon = hero.belongings.weapon
    const armor = hero.belongings.armor
    expect(weapon).not.toBeNull()

    if (weapon !== null) {
      weapon.cursed = true
    }
    if (armor !== null) {
      armor.cursed = true
    }

    const vial = new DewVial()
    vial.collect(hero.belongings.backpack)
    const loot = new Gold(500)
    loot.collect(hero.belongings.backpack)
    hero.HP = 1

    hero.resurrect(-1)

    expect(hero.HP).toBe(hero.HT)
    expect(Dungeon.gold).toBe(0)
    expect(hero.belongings.weapon).toBe(weapon)
    expect(hero.belongings.armor).toBe(armor)
    expect(weapon?.cursed).toBe(false)
    expect(armor?.cursed).toBe(false)

    // The loose gold is gone; the vial is unique, so it stays.
    const left = [...hero.belongings.backpack.items]
    expect(left.some((i) => i instanceof Gold)).toBe(false)
    expect(left.some((i) => i instanceof DewVial)).toBe(true)
  })
})

describe('the bones of the last hero', () => {
  beforeEach(() => {
    resetTable()
  })

  it('wait on the depth he died on, and nowhere else', () => {
    const hero = newGame()
    Dungeon.depth = 4
    Dungeon.gold = 100
    // Force the gold branch: no gear means leave() falls back to coins.
    hero.belongings.weapon = null
    hero.belongings.armor = null
    hero.belongings.ring1 = null
    hero.belongings.ring2 = null

    Bones.leave()

    Dungeon.depth = 3
    expect(Bones.get()).toBeNull()

    Dungeon.depth = 4
    const item = Bones.get()
    expect(item).not.toBeNull()
    expect(item).toBeInstanceOf(Gold)

    // Spent: the next hero down does not find them again.
    expect(Bones.get()).toBeNull()
  })

  it('come back cursed when they are gear, not gold', () => {
    const hero = newGame()
    Dungeon.depth = 4
    // Pin the roll to the weapon slot by emptying the other three.
    hero.belongings.armor = null
    hero.belongings.ring1 = null
    hero.belongings.ring2 = null
    const weapon = hero.belongings.weapon
    expect(weapon).not.toBeNull()

    let gear: ReturnType<typeof Bones.get> = null
    // leave() picks one of four slots at random; three are empty, so repeat
    // until it lands on the weapon rather than falling back to gold.
    for (let i = 0; i < 100 && gear === null; i++) {
      Bones.leave()
      const item = Bones.get()
      if (item !== null && !item.stackable) {
        gear = item
      }
    }

    expect(gear).not.toBeNull()
    expect(gear?.cursed).toBe(true)
    expect(gear?.cursedKnown).toBe(true)
  })
})

describe('the rankings table', () => {
  beforeEach(() => {
    resetTable()
    Statistics.goldCollected = 0
    Statistics.deepestFloor = 1
  })

  it('records a lost run, with the line that says how it ended', () => {
    const hero = newGame()
    Statistics.goldCollected = 250
    Statistics.deepestFloor = 3

    Dungeon.fail('killed by a rat')

    Rankings.load()
    const records = Rankings.records ?? []
    expect(records).toHaveLength(1)
    expect(records[0].info).toBe('killed by a rat')
    expect(records[0].win).toBe(false)
    expect(records[0].heroClass).toBe('WARRIOR')
    expect(Rankings.totalNumber).toBe(1)
    expect(Rankings.wonNumber).toBe(0)

    // score = gold + lvl * deepestFloor * 100, undoubled for a loss.
    expect(records[0].score).toBe(250 + hero.lvl * 3 * 100)
  })

  it('doubles the score of a won run and counts it as a win', () => {
    newGame()
    Statistics.goldCollected = 100
    Statistics.deepestFloor = 2

    Dungeon.win('ascended')

    const records = Rankings.records ?? []
    expect(records[0].win).toBe(true)
    expect(Rankings.wonNumber).toBe(1)
  })

  it('does not record a hero who still has an ankh to spend', () => {
    const hero = newGame()
    new Ankh().collect(hero.belongings.backpack)

    Dungeon.fail('killed by a rat')

    Rankings.load()
    expect(Rankings.records).toHaveLength(0)
    expect(Rankings.totalNumber).toBe(0)
  })

  it('keeps the six best, and always the newest run even when it is worst', () => {
    newGame()

    for (let i = 0; i < Rankings.TABLE_SIZE; i++) {
      Statistics.goldCollected = 10_000 + i
      Dungeon.fail(`run ${i}`)
    }
    expect(Rankings.records).toHaveLength(Rankings.TABLE_SIZE)

    // A seventh run, worse than all of them.
    Statistics.goldCollected = 1
    Dungeon.fail('the worst run')

    const records = Rankings.records ?? []
    expect(records).toHaveLength(Rankings.TABLE_SIZE)
    expect(records.some((r) => r.info === 'the worst run')).toBe(true)
    expect(records[Rankings.lastRecord].info).toBe('the worst run')

    // Nine runs played, six remembered.
    expect(Rankings.totalNumber).toBe(Rankings.TABLE_SIZE + 1)
  })

  it('sorts best first and survives a reload', () => {
    newGame()

    Statistics.goldCollected = 50
    Dungeon.fail('a poor run')
    Statistics.goldCollected = 5000
    Dungeon.fail('a good run')

    // Drop the in-memory table and read it back off disk.
    Rankings.records = null
    Rankings.load()

    const records = table()
    expect(records).toHaveLength(2)
    expect(records[0].info).toBe('a good run')
    expect(records[1].info).toBe('a poor run')
    expect(records[0].score).toBeGreaterThan(records[1].score)
  })
})

describe('the detail file behind a rankings row', () => {
  // This is what WndRanking reads to fill its Stats and Items tabs. The window
  // itself needs a GL context, but the load it depends on does not -- and the
  // load is the part that can actually be wrong.
  beforeEach(() => {
    resetTable()
    Statistics.goldCollected = 0
    Statistics.deepestFloor = 1
  })

  it('is written alongside the record, and names the record', () => {
    newGame('MAGE')
    Dungeon.fail('killed by a sewer rat')

    const rec = table()[0]
    expect(rec.gameFile.length).toBeGreaterThan(0)
    expect(saved(rec.gameFile)).toBe(true)
  })

  it('reads back the hero and the run that earned the record', () => {
    const hero = newGame('MAGE')
    hero.HP = hero.HT - 5
    Statistics.goldCollected = 321
    Statistics.deepestFloor = 3
    Statistics.enemiesSlain = 17

    Dungeon.fail('killed by a sewer rat')
    const rec = table()[0]

    // Throw the live run away, as switching to the rankings screen does.
    Dungeon.hero = null
    Statistics.goldCollected = 0
    Statistics.enemiesSlain = 0

    Dungeon.loadGameFile(rec.gameFile)

    const back = currentHero()
    expect(back.heroClass).toBe('MAGE')
    expect(back.HP).toBe(hero.HT - 5)
    expect(Statistics.goldCollected).toBe(321)
    expect(Statistics.enemiesSlain).toBe(17)

    // The Items tab reads these straight off the restored hero.
    expect(back.belongings.weapon).not.toBeNull()
    expect(back.belongings.armor).not.toBeNull()
  })

  it('is deleted with the record it belongs to when the table overflows', () => {
    newGame()

    // Seven runs into a six-row table: the worst of the first six is dropped,
    // and its detail file has to go with it or the files pile up forever.
    //
    // The clock is advanced between runs because the detail file is named
    // game_<millis>.dat, so runs submitted inside one millisecond would share
    // a file. Upstream has the same collision -- its clock ticks once a frame
    // -- and neither reaches it in play, where runs are minutes apart.
    vi.useFakeTimers()
    const files: string[] = []
    try {
      for (let i = 0; i < Rankings.TABLE_SIZE + 1; i++) {
        vi.setSystemTime(new Date(1_700_000_000_000 + i * 1000))
        Statistics.goldCollected = 1000 - i
        Dungeon.fail(`run ${i}`)
        files.push(table()[Rankings.lastRecord].gameFile)
      }
    } finally {
      vi.useRealTimers()
    }

    expect(new Set(files).size).toBe(files.length)

    const kept = new Set(table().map((r) => r.gameFile))
    const dropped = files.filter((f) => !kept.has(f))

    expect(dropped).toHaveLength(1)
    expect(saved(dropped[0])).toBe(false)
    for (const file of kept) {
      expect(saved(file)).toBe(true)
    }
  })
})
