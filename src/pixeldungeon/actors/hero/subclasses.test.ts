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

import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

// The choice window cannot be laid out without GL. A stand-in records what
// it was offered, and binds itself into `late` as the real one does.
const offered: { tome: unknown; ways: string[] }[] = []
vi.mock('@/pixeldungeon/windows/WndChooseWay', async () => {
  const { bindLate } = await import('@/pixeldungeon/late')
  class WndChooseWay {
    constructor(tome: unknown, ...ways: (string | undefined)[]) {
      offered.push({ tome, ways: ways.filter((w): w is string => w !== undefined) })
    }
  }
  bindLate('WndChooseWay', WndChooseWay as never)
  return { WndChooseWay }
})

import '@/pixeldungeon/registry'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Badges } from '@/pixeldungeon/Badges'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Char } from '@/pixeldungeon/actors/Char'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Combo } from '@/pixeldungeon/actors/buffs/Combo'
import { Fury } from '@/pixeldungeon/actors/buffs/Fury'
import { Hunger } from '@/pixeldungeon/actors/buffs/Hunger'
import { SnipersMark } from '@/pixeldungeon/actors/buffs/SnipersMark'
import { Rat } from '@/pixeldungeon/actors/mobs/Rat'
import { Tengu } from '@/pixeldungeon/actors/mobs/Tengu'
import { Item } from '@/pixeldungeon/items/Item'
import { ClothArmor } from '@/pixeldungeon/items/armor/ClothArmor'
import { TomeOfMastery } from '@/pixeldungeon/items/TomeOfMastery'
import { WandOfMagicMissile } from '@/pixeldungeon/items/wands/WandOfMagicMissile'
import { ShortSword } from '@/pixeldungeon/items/weapon/melee/ShortSword'
import { Dart } from '@/pixeldungeon/items/weapon/missiles/Dart'
import { Level } from '@/pixeldungeon/levels/Level'
import { SewerLevel } from '@/pixeldungeon/levels/SewerLevel'
import { Move } from './HeroAction'
import { Hero } from './Hero'
import { HeroClasses } from './HeroClass'

function newGame(): Hero {
  Actor.clear()
  offered.length = 0
  Dungeon.depth = 1
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)

  const hero = new Hero()
  Dungeon.hero = hero

  Dungeon.level = null as unknown as Level
  const level = new SewerLevel()
  level.create()
  Dungeon.level = level

  hero.pos = level.entrance
  Actor.add(hero)
  Buff.affect(hero, Hunger)
  return hero
}

function ratBeside(hero: Hero): Rat {
  const rat = new Rat()
  for (const n of Level.NEIGHBOURS8) {
    const c = hero.pos + n
    if (Level.passable[c] && Actor.findChar(c) === null) {
      rat.pos = c
      break
    }
  }
  rat.HP = rat.HT = 1000
  rat.dr = () => 0
  Dungeon.level.mobs.add(rat)
  Actor.add(rat)
  return rat
}

beforeAll(() => {
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

beforeEach(() => {
  // A fresh set of earned-for-good badges for each test.
  ;(Badges as unknown as { global: Set<string> }).global = new Set()
  Badges.reset()
  newGame()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('the Tome of Mastery', () => {
  function read(hero: Hero, tome = new TomeOfMastery()): TomeOfMastery {
    tome.collect(hero.belongings.backpack)
    tome.execute(hero, TomeOfMastery.AC_READ)
    return tome
  }

  it.each([
    ['WARRIOR', ['GLADIATOR', 'BERSERKER']],
    ['MAGE', ['BATTLEMAGE', 'WARLOCK']],
    ['ROGUE', ['ASSASSIN', 'FREERUNNER']],
    ['HUNTRESS', ['SNIPER', 'WARDEN']],
  ] as const)('offers a %s his class’s two ways', (cls, ways) => {
    const hero = Dungeon.hero as Hero
    hero.heroClass = cls
    read(hero)
    expect(offered.at(-1)?.ways).toEqual(ways)
  })

  it('offers a hero with a way only the other one', () => {
    const hero = Dungeon.hero as Hero
    hero.heroClass = 'WARRIOR'
    hero.subClass = 'GLADIATOR'
    expect(new TomeOfMastery().getName()).toBe('Tome of Remastery')
    read(hero)
    expect(offered.at(-1)?.ways).toEqual(['BERSERKER'])
  })

  it('sets the way chosen, is spent, and takes time to read', () => {
    const hero = Dungeon.hero as Hero
    hero.heroClass = 'MAGE'
    const tome = read(hero)
    const spend = vi.spyOn(hero, 'spend')

    tome.choose('WARLOCK')

    expect(hero.subClass).toBe('WARLOCK')
    expect(hero.belongings.backpack.items).not.toContain(tome)
    expect(spend).toHaveBeenCalledWith(TomeOfMastery.TIME_TO_READ)
  })

  it('makes a badly hurt berserker furious at once', () => {
    const hero = Dungeon.hero as Hero
    hero.heroClass = 'WARRIOR'
    hero.HT = 100
    hero.HP = 30
    read(hero).choose('BERSERKER')
    expect(hero.buff(Fury)).not.toBeNull()
  })

  it('is remembered for the class once picked up, and given to its next heroes', () => {
    const hero = Dungeon.hero as Hero
    hero.heroClass = 'ROGUE'
    new TomeOfMastery().doPickUp(hero)
    expect(Badges.isUnlocked('MASTERY_ROGUE')).toBe(true)

    const next = newGame()
    HeroClasses.initHero('ROGUE', next)
    expect(next.belongings.getItem(TomeOfMastery)).not.toBeNull()
  })
})

describe('Tengu', () => {
  function tomeDropped(): boolean {
    const tengu = new Tengu()
    tengu.pos = Dungeon.level.randomRespawnCell()
    Dungeon.level.mobs.add(tengu)
    tengu.die(null)
    return Dungeon.level.heaps.get(tengu.pos)?.items.some((i) => i instanceof TomeOfMastery) ?? false
  }

  it('drops the tome for a class that has not mastered its craft', () => {
    ;(Dungeon.hero as Hero).heroClass = 'WARRIOR'
    expect(tomeDropped()).toBe(true)
  })

  it('does not drop it again for a class that has, unless the hero has a way already', () => {
    const hero = Dungeon.hero as Hero
    hero.heroClass = 'WARRIOR'
    ;(Badges as unknown as { global: Set<string> }).global.add('MASTERY_WARRIOR')
    expect(tomeDropped()).toBe(false)

    newGame()
    ;(Dungeon.hero as Hero).heroClass = 'WARRIOR'
    ;(Dungeon.hero as Hero).subClass = 'GLADIATOR'
    expect(tomeDropped()).toBe(true)
  })
})

describe('the ways', () => {
  it('a gladiator’s third hit in a row starts to add damage', () => {
    const hero = Dungeon.hero as Hero
    hero.subClass = 'GLADIATOR'
    hero.belongings.weapon = new ShortSword()
    const rat = ratBeside(hero)

    expect(hero.attackProc(rat, 10)).toBe(10)
    expect(hero.attackProc(rat, 10)).toBe(10)
    // Third: a fifth of the damage per hit beyond two.
    expect(hero.attackProc(rat, 10)).toBe(12)
    expect(hero.buff(Combo)?.count).toBe(3)
  })

  it('a berserker brought below 40% health is furious, and hits half as hard again', () => {
    const hero = Dungeon.hero as Hero
    hero.subClass = 'BERSERKER'
    hero.HT = hero.HP = 100

    // A damage source is never null upstream: Char.damage reads its class.
    const source = new Rat()
    hero.damage(50, source)
    expect(hero.buff(Fury)).toBeNull()

    hero.damage(15, source)
    expect(hero.buff(Fury)).not.toBeNull()

    hero.belongings.weapon = null
    hero.STR = 10
    // Unarmed at strength 10 is 1, so fury makes it... 1 still, truncated;
    // with a weapon the extra half shows.
    const sword = new ShortSword()
    hero.belongings.weapon = sword
    const roll = vi.spyOn(sword, 'damageRoll').mockReturnValue(10)
    expect(hero.damageRoll()).toBe(15)
    roll.mockRestore()
  })

  it('a battlemage’s blow charges his wand, and its charges add to the blow', () => {
    const hero = Dungeon.hero as Hero
    hero.subClass = 'BATTLEMAGE'
    const wand = new WandOfMagicMissile()
    wand.curCharges = 1
    hero.belongings.weapon = wand
    const rat = ratBeside(hero)

    const dmg = hero.attackProc(rat, 5)
    expect(wand.curCharges).toBe(2)
    expect(dmg).toBe(5 + 2)
  })

  it('a battlemage falls through to the sniper’s mark, as upstream: his throws mark too', () => {
    const hero = Dungeon.hero as Hero
    hero.subClass = 'BATTLEMAGE'
    const rat = ratBeside(hero)
    hero.belongings.weapon = new WandOfMagicMissile()
    hero.rangedWeapon = new Dart()

    hero.attackProc(rat, 5)
    expect(hero.buff(SnipersMark)?.object).toBe(rat.id())
    hero.rangedWeapon = null
  })

  it('a sniper’s missile ignores armour', () => {
    const hero = Dungeon.hero as Hero
    hero.subClass = 'SNIPER'
    const rat = ratBeside(hero)
    const dr = vi.spyOn(rat, 'dr').mockReturnValue(1000)
    vi.spyOn(Char, 'hit').mockReturnValue(true)

    hero.rangedWeapon = new Dart()
    hero.attack(rat)
    expect(dr).not.toHaveBeenCalled()
    hero.rangedWeapon = null

    hero.attack(rat)
    expect(dr).toHaveBeenCalled()
  })

  it('a sniper’s mark halves the time to throw at its target', () => {
    const hero = Dungeon.hero as Hero
    const rat = ratBeside(hero)
    const darts = new Dart(5)
    darts.collect(hero.belongings.backpack)
    ;(Item as unknown as { curUser: Hero }).curUser = hero
    ;(Item as unknown as { curItem: Item }).curItem = darts
    const spend = vi.spyOn(hero, 'spendAndNext')

    darts.cast(hero, rat.pos)
    const plain = spend.mock.calls.at(-1)?.[0] as number

    const mark = Buff.affect(hero, SnipersMark) as SnipersMark
    mark.object = rat.id()
    darts.cast(hero, rat.pos)
    expect(spend.mock.calls.at(-1)?.[0]).toBeCloseTo(plain / 2)
    expect(hero.buff(SnipersMark)).toBeNull()
  })

  it('an assassin’s surprise attack hits harder', () => {
    const hero = Dungeon.hero as Hero
    const rat = ratBeside(hero)
    ;(rat as unknown as { enemySeen: boolean }).enemySeen = false

    expect(rat.defenseProc(hero, 10)).toBe(10)
    hero.subClass = 'ASSASSIN'
    let more = false
    for (let n = 0; n < 20; n++) {
      more ||= rat.defenseProc(hero, 10) > 10
    }
    expect(more).toBe(true)
  })

  it('a freerunner on the move dodges twice as well', () => {
    const hero = Dungeon.hero as Hero
    hero.heroClass = 'ROGUE'
    hero.subClass = 'FREERUNNER'
    const rat = ratBeside(hero)

    hero.curAction = null
    const still = hero.defenseSkill(rat)
    hero.curAction = new Move(hero.pos)
    expect(hero.defenseSkill(rat)).toBe(still * 2)
  })
})

describe('two hero bugs the subclasses exposed', () => {
  it('only a rogue turns spare strength over his armour into evasion', () => {
    const hero = Dungeon.hero as Hero
    const rat = ratBeside(hero)
    hero.belongings.armor = new ClothArmor()
    hero.STR = 20 // far more than cloth armour asks

    hero.heroClass = 'WARRIOR'
    const warrior = hero.defenseSkill(rat)
    hero.heroClass = 'ROGUE'
    expect(hero.defenseSkill(rat)).toBeGreaterThan(warrior)
  })

  it('being hurt stops a hero resting to full health', () => {
    const hero = Dungeon.hero as Hero
    hero.HT = hero.HP = 50
    hero.restoreHealth = true
    hero.damage(1, new Rat())
    expect(hero.restoreHealth).toBe(false)
  })
})

describe('the third boss, by way', () => {
  it('is remembered per way, and all eight earn their own badge', () => {
    const hero = Dungeon.hero as Hero
    Dungeon.depth = 15
    const display = vi.spyOn(Badges, 'displayBadge')
    const ways = [
      'GLADIATOR',
      'BERSERKER',
      'WARLOCK',
      'BATTLEMAGE',
      'FREERUNNER',
      'ASSASSIN',
      'SNIPER',
      'WARDEN',
    ] as const
    for (const way of ways) {
      hero.subClass = way
      Badges.validateBossSlain()
    }
    expect(display).toHaveBeenCalledWith('BOSS_SLAIN_3_ALL_SUBCLASSES')
    expect(display.mock.calls.filter((c) => c[0] === 'BOSS_SLAIN_3_ALL_SUBCLASSES').length).toBe(1)
  })
})
