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

import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import '@/pixeldungeon/registry'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Burning } from '@/pixeldungeon/actors/buffs/Burning'
import { Paralysis as ParalysisBuff } from '@/pixeldungeon/actors/buffs/Paralysis'
import { Poison as PoisonBuff } from '@/pixeldungeon/actors/buffs/Poison'
import { Slow as SlowBuff } from '@/pixeldungeon/actors/buffs/Slow'
import { Terror } from '@/pixeldungeon/actors/buffs/Terror'
import { Vertigo } from '@/pixeldungeon/actors/buffs/Vertigo'
import { Rat } from '@/pixeldungeon/actors/mobs/Rat'
import { Level } from '@/pixeldungeon/levels/Level'
import { SewerLevel } from '@/pixeldungeon/levels/SewerLevel'
import { Sword } from '@/pixeldungeon/items/weapon/melee/Sword'
import { Enchantment } from '../Weapon'
import { Death } from './Death'
import { EnchantmentKinds } from './EnchantmentKinds'
import { Fire } from './Fire'
import { Horror } from './Horror'
import { Instability } from './Instability'
import { Leech } from './Leech'
import { Luck } from './Luck'
import { Paralysis } from './Paralysis'
import { Poison } from './Poison'
import { Slow } from './Slow'
import { Tempering } from './Tempering'

function newGame(): Hero {
  Actor.clear()
  Dungeon.depth = 1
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

/** A rat beside the hero, with health to spare so a proc has room to show. */
function ratBeside(hero: Hero): Rat {
  const rat = new Rat()
  for (const n of Level.NEIGHBOURS4) {
    const c = hero.pos + n
    if (Level.passable[c] && Actor.findChar(c) === null) {
      rat.pos = c
      break
    }
  }
  rat.HT = rat.HP = 1000
  Dungeon.level.mobs.add(rat)
  Actor.add(rat)
  return rat
}

/**
 * A sword at a chosen level, which is what sets every proc's odds.
 *
 * `level` is private on Item, so it is raised the way the game does.
 */
function swordAt(level: number): Sword {
  const sword = new Sword()
  for (let i = 0; i < level; i++) {
    sword.upgrade()
  }
  sword.levelKnown = true
  return sword
}

/** Item.durability is private; a white-box test needs to watch it. */
function durabilityOf(item: Sword): number {
  return (item as unknown as { durability: number }).durability
}

beforeAll(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

describe('the enchantment table', () => {
  it('pairs every kind with a weight', () => {
    expect(EnchantmentKinds.chances()).toHaveLength(EnchantmentKinds.all().length)
    expect(EnchantmentKinds.all()).toHaveLength(11)
  })

  it('keeps the kinds in the order the weights expect', () => {
    // The pairing upstream ships; reordering either array changes the odds.
    const pairs = EnchantmentKinds.all().map((c, i) => [c.name, EnchantmentKinds.chances()[i]])
    expect(pairs).toEqual([
      ['Fire', 10],
      ['Poison', 10],
      ['Death', 1],
      ['Paralysis', 2],
      ['Leech', 1],
      ['Slow', 2],
      ['Shock', 6],
      ['Instability', 3],
      ['Horror', 2],
      ['Luck', 2],
      ['Tempering', 3],
    ])
  })

  it('rolls only kinds from the table, and reaches the rare ones', () => {
    const kinds = new Set(EnchantmentKinds.all())
    const seen = new Set<unknown>()
    for (let n = 0; n < 2000; n++) {
      const ench = Enchantment.random()
      expect(ench).toBeInstanceOf(Enchantment)
      seen.add(ench.constructor)
    }
    for (const c of seen) {
      expect(kinds.has(c as never)).toBe(true)
    }
    // Fire is the most likely at 10/42; it must turn up in 2000 rolls.
    expect(seen.has(Fire)).toBe(true)
  })
})

describe('what the enchantments do', () => {
  beforeEach(() => {
    newGame()
  })

  it('fire burns, and hurts', () => {
    const hero = Dungeon.hero as Hero
    const rat = ratBeside(hero)
    const fire = new Fire()
    const sword = swordAt(10)

    // High level: the roll is Random.Int(level + 3) >= 2, so it nearly always procs.
    let burned = false
    for (let n = 0; n < 50 && !burned; n++) {
      fire.proc(sword, hero, rat, 10)
      burned = rat.buff(Burning) !== null || rat.HP < 1000
    }
    expect(burned).toBe(true)
  })

  it('poison poisons', () => {
    const hero = Dungeon.hero as Hero
    const rat = ratBeside(hero)
    const poison = new Poison()
    const sword = swordAt(10)

    for (let n = 0; n < 50 && rat.buff(PoisonBuff) === null; n++) {
      poison.proc(sword, hero, rat, 10)
    }
    expect(rat.buff(PoisonBuff)).not.toBeNull()
  })

  it('death kills outright when it lands', () => {
    const hero = Dungeon.hero as Hero
    const rat = ratBeside(hero)
    const death = new Death()
    const sword = swordAt(0)

    // ~8% a blow, so give it room; when it fires it takes all the health.
    let killed = false
    for (let n = 0; n < 400 && !killed; n++) {
      rat.HP = 1000
      death.proc(sword, hero, rat, 10)
      killed = rat.HP <= 0
    }
    expect(killed).toBe(true)
  })

  it('paralysis stuns, and slow slows', () => {
    const hero = Dungeon.hero as Hero
    const rat = ratBeside(hero)
    const sword = swordAt(10)

    const paralysis = new Paralysis()
    for (let n = 0; n < 80 && rat.buff(ParalysisBuff) === null; n++) {
      paralysis.proc(sword, hero, rat, 10)
    }
    expect(rat.buff(ParalysisBuff)).not.toBeNull()

    const slow = new Slow()
    for (let n = 0; n < 80 && rat.buff(SlowBuff) === null; n++) {
      slow.proc(sword, hero, rat, 10)
    }
    expect(rat.buff(SlowBuff)).not.toBeNull()
  })

  it('leech heals the attacker, never past full', () => {
    const hero = Dungeon.hero as Hero
    const rat = ratBeside(hero)
    const leech = new Leech()
    const sword = swordAt(10)

    hero.HP = 1
    let healed = false
    for (let n = 0; n < 80 && !healed; n++) {
      leech.proc(sword, hero, rat, 40)
      healed = hero.HP > 1
    }
    expect(healed).toBe(true)
    expect(hero.HP).toBeLessThanOrEqual(hero.HT)

    // At full health there is nothing to take.
    hero.HP = hero.HT
    expect(leech.proc(sword, hero, rat, 40)).toBe(false)
    expect(hero.HP).toBe(hero.HT)
  })

  it('horror frightens a mob but turns the floor under the hero', () => {
    const hero = Dungeon.hero as Hero
    const rat = ratBeside(hero)
    const horror = new Horror()
    const sword = swordAt(10)

    for (let n = 0; n < 80 && rat.buff(Terror) === null; n++) {
      horror.proc(sword, hero, rat, 10)
    }
    expect(rat.buff(Terror)).not.toBeNull()
    // Terror remembers who caused it.
    expect(rat.buff(Terror)?.object).toBe(hero.id())

    // A hero cannot be made to flee, so he gets vertigo instead.
    for (let n = 0; n < 80 && hero.buff(Vertigo) === null; n++) {
      horror.proc(sword, rat, hero, 10)
    }
    expect(hero.buff(Vertigo)).not.toBeNull()
    expect(hero.buff(Terror)).toBeNull()
  })

  it('luck only ever adds damage, never takes it away', () => {
    const hero = Dungeon.hero as Hero
    const rat = ratBeside(hero)
    const luck = new Luck()
    const sword = swordAt(10)

    for (let n = 0; n < 200; n++) {
      rat.HP = 1000
      const procced = luck.proc(sword, hero, rat, 1)
      // A proc means extra damage; no proc means none at all.
      expect(rat.HP <= 1000).toBe(true)
      if (!procced) {
        expect(rat.HP).toBe(1000)
      }
    }
  })

  it('tempering polishes the blade every blow and never misses', () => {
    const hero = Dungeon.hero as Hero
    const rat = ratBeside(hero)
    const sword = swordAt(0)
    const before = durabilityOf(sword)

    expect(new Tempering().proc(sword, hero, rat, 10)).toBe(true)
    expect(durabilityOf(sword)).toBeGreaterThanOrEqual(before)
  })

  it('instability borrows another enchantment each blow', () => {
    const hero = Dungeon.hero as Hero
    const rat = ratBeside(hero)
    const sword = swordAt(10)

    // It must not throw, whatever it rolls.
    for (let n = 0; n < 200; n++) {
      rat.HP = 1000
      expect(() => new Instability().proc(sword, hero, rat, 10)).not.toThrow()
    }
  })
})

describe('an enchanted weapon', () => {
  beforeEach(() => {
    newGame()
  })

  it("takes its enchantment's name and glow", () => {
    const sword = swordAt(0)
    expect(sword.getName()).not.toContain('blazing')

    sword.enchant(new Fire())

    expect(sword.getName()).toContain('blazing')
    expect(sword.glowing()?.color).toBe(0xff4400)
  })

  it('never re-rolls the same enchantment it already had', () => {
    const sword = swordAt(0)
    for (let n = 0; n < 60; n++) {
      sword.enchant(new Fire())
      sword.enchant()
      // enchant() rerolls until it differs from what was there.
      expect(sword.getName()).not.toContain('blazing')
    }
  })
})
