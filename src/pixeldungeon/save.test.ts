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
import { readFile } from '@/java/files'
import { Bundle } from '@/watabou/utils/Bundle'
import { DewVial } from '@/pixeldungeon/items/DewVial'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { GamesInProgress } from '@/pixeldungeon/GamesInProgress'
import { Journal } from '@/pixeldungeon/Journal'
import { Statistics } from '@/pixeldungeon/Statistics'
import { Hunger } from '@/pixeldungeon/actors/buffs/Hunger'
import { Regeneration } from '@/pixeldungeon/actors/buffs/Regeneration'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Gold } from '@/pixeldungeon/items/Gold'
import { Potion } from '@/pixeldungeon/items/potions/Potion'
import { PotionOfFrost } from '@/pixeldungeon/items/potions/PotionOfFrost'
import { PotionOfHealing } from '@/pixeldungeon/items/potions/PotionOfHealing'
import { PotionOfMight } from '@/pixeldungeon/items/potions/PotionOfMight'
import { PotionOfPurity } from '@/pixeldungeon/items/potions/PotionOfPurity'
import { PotionOfStrength } from '@/pixeldungeon/items/potions/PotionOfStrength'
import { Level } from '@/pixeldungeon/levels/Level'
import { StartScene } from '@/pixeldungeon/scenes/StartScene'
import type { HeroClass } from '@/pixeldungeon/actors/hero/HeroClass'
import { RingOfShadows, Shadows } from '@/pixeldungeon/items/rings/RingOfShadows'
import { Wand } from '@/pixeldungeon/items/wands/Wand'

/** What InterlevelScene's DESCEND does for a new game. */
function newGame(): Hero {
  StartScene.curClass = 'WARRIOR'
  Dungeon.deleteGame('WARRIOR', true)
  // Deliberately not sized here: Dungeon must size it itself, as on a real boot.
  Dungeon.visible = []
  Dungeon.init()
  const level = Dungeon.newLevel()
  Dungeon.switchLevel(level, level.entrance)
  return Dungeon.hero as Hero
}

/** Reads Dungeon.hero back without TypeScript narrowing it to the null just assigned. */
function currentHero(): Hero {
  const hero = Dungeon.hero
  expect(hero).not.toBeNull()
  return hero as Hero
}

/** The same, for whichever class is asked for. */
function newGameAs(cl: HeroClass): Hero {
  StartScene.curClass = cl
  Dungeon.deleteGame(cl, true)
  Dungeon.visible = []
  Dungeon.init()
  const level = Dungeon.newLevel()
  Dungeon.switchLevel(level, level.entrance)
  return Dungeon.hero as Hero
}

/** What InterlevelScene's CONTINUE does. */
function continueGame(): Hero {
  Dungeon.loadGame('WARRIOR')
  const level = Dungeon.loadLevel('WARRIOR')
  const hero = Dungeon.hero as Hero
  Dungeon.switchLevel(level, hero.pos)
  return hero
}

beforeAll(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

beforeEach(() => {
  Dungeon.hero = null
})

describe('Dungeon.init', () => {
  it('starts a warrior on depth 1 with his kit and his needs', () => {
    const hero = newGame()

    expect(Dungeon.depth).toBe(1)
    expect(hero.heroClass).toBe('WARRIOR')
    expect(hero.STR).toBe(Hero.STARTING_STR + 1)
    expect(hero.belongings.weapon?.constructor.name).toBe('ShortSword')
    expect(hero.buff(Hunger)).not.toBeNull()
    expect(hero.buff(Regeneration)).not.toBeNull()
    // The run owes the hero exactly one dew vial. Depth 1 places it on a
    // 1-in-3 roll and clears the flag when it does, so the invariant is that
    // the vial is either still owed or already on the floor -- never both,
    // never neither. Asserting the flag alone was flaky once the sewers
    // started placing it.
    const placed = [...Dungeon.level.heaps.values()].some((heap) =>
      heap.items.some((item) => item instanceof DewVial),
    )
    expect(Dungeon.dewVial !== placed).toBe(true)
  })
})

describe('a saved game', () => {
  it('comes back with the hero, his pack and the run state', () => {
    const hero = newGame()
    hero.HP = 13
    hero.lvl = 3
    hero.exp = 7
    hero.STR = 14
    new PotionOfHealing().collect(hero.belongings.backpack)
    Dungeon.gold = 42
    Dungeon.potionOfStrength = 1
    Statistics.enemiesSlain = 9
    Journal.add('GARDEN')
    const pos = hero.pos
    const pack = hero.belongings.backpack.items.map((item) => item.constructor.name)

    Dungeon.saveAll()
    Dungeon.hero = null
    Dungeon.gold = 0
    Statistics.reset()
    Journal.reset()

    const loaded = continueGame()

    expect(loaded).not.toBe(hero)
    expect(loaded.heroClass).toBe('WARRIOR')
    expect(loaded.HP).toBe(13)
    expect(loaded.lvl).toBe(3)
    expect(loaded.exp).toBe(7)
    expect(loaded.STR).toBe(14)
    expect(loaded.pos).toBe(pos)
    expect(loaded.belongings.weapon?.constructor.name).toBe('ShortSword')
    expect(loaded.belongings.armor?.constructor.name).toBe('ClothArmor')
    expect(loaded.belongings.backpack.items.map((item) => item.constructor.name)).toEqual(pack)
    expect(loaded.buff(Hunger)).not.toBeNull()
    expect(loaded.buff(Regeneration)).not.toBeNull()
    expect(Dungeon.depth).toBe(1)
    expect(Dungeon.gold).toBe(42)
    expect(Dungeon.potionOfStrength).toBe(1)
    expect(Statistics.enemiesSlain).toBe(9)
    expect(Journal.records.map((rec) => `${rec.feature}@${rec.depth}`)).toEqual(['GARDEN@1'])
  })

  it('lets the restored hero see, even when nothing sized the view yet', () => {
    newGame()
    Dungeon.saveAll()
    Dungeon.visible = []

    const loaded = continueGame()

    expect(Dungeon.visible.length).toBe(Level.LENGTH)
    expect(Dungeon.visible[loaded.pos]).toBe(true)
  })

  it('keeps the potion colours of its own run (each colour is its own sprite)', () => {
    newGame()
    const kinds = [PotionOfHealing, PotionOfFrost, PotionOfStrength, PotionOfMight, PotionOfPurity]
    const colors = kinds.map((Kind) => new Kind().getImage())

    Dungeon.saveAll()
    // Reshuffle, as a new run would; the save must put this run's colours back.
    Potion.initColors()
    continueGame()

    expect(kinds.map((Kind) => new Kind().getImage())).toEqual(colors)
  })

  it('stores under the Java names, so the save format matches upstream', () => {
    newGame()
    Dungeon.saveAll()

    const bundle = Bundle.read(readFile(Dungeon.gameFile('WARRIOR'))) as Bundle
    const hero = bundle.getBundle('hero')
    expect(hero.getString('__className')).toBe('com.watabou.pixeldungeon.actors.hero.Hero')
    expect(hero.getString('class')).toBe('WARRIOR')
    expect(hero.getString('subClass')).toBe('NONE')
    expect(bundle.getInt('depth')).toBe(1)
    expect(bundle.getString('version')).not.toBe('')
  })

  it('carries items that fell through a chasm to the floor below', () => {
    newGame()
    const gold = new Gold(5)
    Dungeon.dropToChasm(gold)
    Dungeon.saveAll()

    Dungeon.droppedItems = new Map()
    continueGame()

    const dropped = Dungeon.droppedItems.get(2) ?? []
    expect(dropped.map((item) => item.constructor.name)).toEqual(['Gold'])
  })
})

describe('GamesInProgress', () => {
  it('previews a saved run, and forgets it once deleted', () => {
    const hero = newGame()
    hero.lvl = 4
    Dungeon.saveAll()

    GamesInProgress.setUnknown('WARRIOR')
    const info = GamesInProgress.check('WARRIOR')
    expect(info?.depth).toBe(1)
    expect(info?.level).toBe(4)
    expect(info?.challenges).toBe(false)

    Dungeon.deleteGame('WARRIOR', true)
    expect(GamesInProgress.check('WARRIOR')).toBeNull()

    GamesInProgress.setUnknown('WARRIOR')
    expect(GamesInProgress.check('WARRIOR')).toBeNull()
  })
})

describe('every class can save and be continued', () => {
  // A rogue starts wearing a Ring of Shadows, and a mage carrying a wand.
  // Both attach a buff that upstream keeps in a non-static inner class, which
  // no save can restore. Bundle used to refuse to *write* those, so saveGame
  // threw, swallowed it, and left no file at all -- a rogue could never
  // continue a run, and nothing but playing one caught it.
  for (const cl of ['WARRIOR', 'MAGE', 'ROGUE', 'HUNTRESS'] as const) {
    it(`${cl.toLowerCase()} writes a game file and reads it back`, () => {
      const hero = newGameAs(cl)
      const depth = Dungeon.depth
      hero.HP = hero.HT - 3

      Dungeon.saveAll()

      // The file has to exist: saveGame swallows its own failures.
      expect(readFile(Dungeon.gameFile(cl))).not.toBeNull()
      expect(GamesInProgress.check(cl)).not.toBeNull()

      Dungeon.hero = null
      Dungeon.loadGame(cl)
      const back = currentHero()

      expect(back.heroClass).toBe(cl)
      expect(back.HP).toBe(hero.HT - 3)
      expect(Dungeon.depth).toBe(depth)
    })
  }

  it('keeps the rogue’s ring on, and gives it a fresh buff', () => {
    const hero = newGameAs('ROGUE')
    expect(hero.belongings.ring1).not.toBeNull()
    expect(hero.buff(Shadows)).not.toBeNull()

    Dungeon.saveAll()
    Dungeon.hero = null
    Dungeon.loadGame('ROGUE')
    const back = currentHero()

    // The ring comes back equipped, and activating it rebuilds the buff --
    // the saved one is dropped on load, exactly as upstream does.
    expect(back.belongings.ring1).toBeInstanceOf(RingOfShadows)
    expect(back.buff(Shadows)).not.toBeNull()
    expect(back.buff(Shadows)).not.toBe(hero.buff(Shadows))
  })

  it('keeps the mage’s wand charging after a reload', () => {
    const hero = newGameAs('MAGE')
    const wand = [...hero.belongings].find((i) => i instanceof Wand) as Wand
    expect(wand).toBeDefined()

    Dungeon.saveAll()
    Dungeon.hero = null
    Dungeon.loadGame('MAGE')
    const back = currentHero()

    const backWand = [...back.belongings].find((i) => i instanceof Wand) as Wand
    expect(backWand).toBeDefined()
    expect(backWand.curCharges).toBe(wand.curCharges)
  })
})
