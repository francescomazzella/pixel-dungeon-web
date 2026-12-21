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
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Burning } from '@/pixeldungeon/actors/buffs/Burning'
import { Charm } from '@/pixeldungeon/actors/buffs/Charm'
import { Frost } from '@/pixeldungeon/actors/buffs/Frost'
import { Hunger } from '@/pixeldungeon/actors/buffs/Hunger'
import { Roots } from '@/pixeldungeon/actors/buffs/Roots'
import { ToxicGas } from '@/pixeldungeon/actors/blobs/ToxicGas'
import { Rat } from '@/pixeldungeon/actors/mobs/Rat'
import { Level } from '@/pixeldungeon/levels/Level'
import { SewerLevel } from '@/pixeldungeon/levels/SewerLevel'
import { ClothArmor } from '@/pixeldungeon/items/armor/ClothArmor'
import { Glyph } from '../Armor'
import { Affection } from './Affection'
import { AntiEntropy } from './AntiEntropy'
import { AutoRepair } from './AutoRepair'
import { Entanglement } from './Entanglement'
import { GlyphKinds } from './GlyphKinds'
import { Metabolism } from './Metabolism'
import { Multiplicity } from './Multiplicity'
import { MirrorImage } from '@/pixeldungeon/actors/mobs/npcs/MirrorImage'
import { Stench } from './Stench'
import { DeferedDamage, Viscosity } from './Viscosity'

function newGame(): Hero {
  Actor.clear()
  Dungeon.depth = 1
  Dungeon.gold = 0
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

/** A rat standing next to the hero: most glyphs need the two adjacent. */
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

function armorAt(level: number): ClothArmor {
  const armor = new ClothArmor()
  for (let i = 0; i < level; i++) {
    armor.upgrade()
  }
  armor.levelKnown = true
  return armor
}

beforeAll(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

describe('the glyph table', () => {
  it('pairs every kind with a weight, all equal', () => {
    expect(GlyphKinds.all()).toHaveLength(11)
    expect(GlyphKinds.chances()).toHaveLength(11)
    // Unlike the enchantments, every glyph is equally likely.
    expect(new Set(GlyphKinds.chances())).toEqual(new Set([1]))
  })

  it('rolls only kinds from the table, and reaches all eleven', () => {
    const kinds = new Set(GlyphKinds.all())
    const seen = new Set<unknown>()
    for (let n = 0; n < 2000; n++) {
      const g = Glyph.random()
      expect(g).toBeInstanceOf(Glyph)
      expect(kinds.has(g.constructor as never)).toBe(true)
      seen.add(g.constructor)
    }
    // Equal weights over 2000 rolls: every one should turn up.
    expect(seen.size).toBe(11)
  })
})

describe('an inscribed armour', () => {
  beforeEach(() => {
    newGame()
  })

  it("takes the glyph's name and glow, and one more tier of protection", () => {
    const armor = armorAt(0)
    const plainDR = armor.DR()
    expect(armor.getName()).not.toContain('stench')
    expect(armor.glowing()).toBeNull()

    armor.inscribe(new Stench())

    expect(armor.getName()).toContain('stench')
    expect(armor.glowing()?.color).toBe(0x22cc44)
    // tier * (2 + level + 1) rather than tier * (2 + level).
    expect(armor.DR()).toBe(plainDR + armor.tier)
  })

  it('never re-rolls the glyph it already had', () => {
    const armor = armorAt(0)
    for (let n = 0; n < 60; n++) {
      armor.inscribe(new Stench())
      armor.inscribe()
      expect(armor.getName()).not.toContain('stench')
    }
  })
})

describe('what the glyphs do', () => {
  beforeEach(() => {
    newGame()
  })

  it('stench gasses whoever struck the wearer', () => {
    const hero = Dungeon.hero as Hero
    const rat = ratBeside(hero)
    const armor = armorAt(10)
    const glyph = new Stench()

    for (let n = 0; n < 60 && Dungeon.level.blobs.get(ToxicGas) === undefined; n++) {
      glyph.proc(armor, rat, hero, 10)
    }
    expect(Dungeon.level.blobs.get(ToxicGas)).toBeDefined()
  })

  it('anti-entropy freezes the attacker and burns the wearer', () => {
    const hero = Dungeon.hero as Hero
    const rat = ratBeside(hero)
    const armor = armorAt(10)
    const glyph = new AntiEntropy()

    for (let n = 0; n < 80 && hero.buff(Burning) === null; n++) {
      glyph.proc(armor, rat, hero, 10)
    }
    expect(hero.buff(Burning)).not.toBeNull()
    expect(rat.buff(Frost)).not.toBeNull()
  })

  it('affection charms both of them, each at the other', () => {
    const hero = Dungeon.hero as Hero
    const rat = ratBeside(hero)
    const armor = armorAt(4)
    const glyph = new Affection()

    for (let n = 0; n < 80 && hero.buff(Charm) === null; n++) {
      glyph.proc(armor, rat, hero, 10)
    }
    expect(hero.buff(Charm)?.object).toBe(rat.id())
    expect(rat.buff(Charm)?.object).toBe(hero.id())
  })

  it('entanglement roots the wearer where he stands', () => {
    const hero = Dungeon.hero as Hero
    const rat = ratBeside(hero)
    const armor = armorAt(5)
    const glyph = new Entanglement()

    for (let n = 0; n < 80 && hero.buff(Roots) === null; n++) {
      glyph.proc(armor, rat, hero, 10)
    }
    expect(hero.buff(Roots)).not.toBeNull()
  })

  it("auto-repair spends the hero's own gold, and nothing when he is broke", () => {
    const hero = Dungeon.hero as Hero
    const rat = ratBeside(hero)
    const armor = armorAt(0)
    const glyph = new AutoRepair()

    Dungeon.gold = 0
    glyph.proc(armor, rat, hero, 10)
    expect(Dungeon.gold).toBe(0)

    Dungeon.gold = 100
    glyph.proc(armor, rat, hero, 10)
    expect(Dungeon.gold).toBe(100 - armor.tier)
  })

  it('metabolism heals, but not while starving', () => {
    const hero = Dungeon.hero as Hero
    const rat = ratBeside(hero)
    const armor = armorAt(10)
    const glyph = new Metabolism()

    // It eats the hero's reserves, so it does nothing without a Hunger buff.
    // A hero in a real game always has one; this harness has to attach it.
    Buff.affect(hero, Hunger)

    hero.HP = 1
    let healed = false
    for (let n = 0; n < 120 && !healed; n++) {
      glyph.proc(armor, rat, hero, 10)
      healed = hero.HP > 1
    }
    expect(healed).toBe(true)
    expect(hero.HP).toBeLessThanOrEqual(hero.HT)

    // Starving, it refuses: there is nothing left to burn.
    const starving = Buff.affect(hero, Hunger)
    // satisfy() subtracts, so a negative energy is what empties the belly.
    starving?.satisfy(-Hunger.STARVING)
    hero.HP = 1
    for (let n = 0; n < 60; n++) {
      glyph.proc(armor, rat, hero, 10)
    }
    expect(hero.HP).toBe(1)
  })

  it('viscosity defers the blow rather than dealing it', () => {
    const hero = Dungeon.hero as Hero
    const rat = ratBeside(hero)
    const armor = armorAt(10)
    const glyph = new Viscosity()

    // It returns 0 when it catches the blow, and the debt is recorded.
    let deferred = false
    for (let n = 0; n < 80 && !deferred; n++) {
      deferred = glyph.proc(armor, rat, hero, 20) === 0
    }
    expect(deferred).toBe(true)
    expect(hero.buff(DeferedDamage)).not.toBeNull()
  })

  it('viscosity pays the debt back a point at a time', () => {
    const hero = Dungeon.hero as Hero
    hero.HT = hero.HP = 100

    const debt = new DeferedDamage()
    debt.attachTo(hero)
    debt.prolong(3)

    debt.act()
    expect(hero.HP).toBe(99)
    debt.act()
    expect(hero.HP).toBe(98)
    debt.act()
    expect(hero.HP).toBe(97)

    // Paid off: the buff lets go.
    expect(hero.buff(DeferedDamage)).toBeNull()
  })

  it('viscosity lets a zero-damage blow through untouched', () => {
    const hero = Dungeon.hero as Hero
    const rat = ratBeside(hero)
    expect(new Viscosity().proc(armorAt(10), rat, hero, 0)).toBe(0)
    expect(hero.buff(DeferedDamage)).toBeNull()
  })
})

describe('the multiplicity glyph', () => {
  beforeEach(() => {
    newGame()
  })

  it('splits off an image of the hero, and charges him for it', () => {
    const hero = Dungeon.hero as Hero
    const rat = ratBeside(hero)
    const armor = armorAt(10)
    const glyph = new Multiplicity()

    hero.HT = hero.HP = 500

    let image: MirrorImage | undefined
    for (let n = 0; n < 120 && image === undefined; n++) {
      glyph.proc(armor, rat, hero, 10)
      image = [...Dungeon.level.mobs].find((m) => m instanceof MirrorImage) as MirrorImage | undefined
    }

    expect(image).toBeDefined()
    // It fights with the numbers the hero had when it was made.
    expect(image?.attackSkill(hero)).toBeGreaterThan(0)
    // And the hero paid in health for it.
    expect(hero.HP).toBeLessThan(500)
  })

  it('makes an image that is spent after a single blow', () => {
    const hero = Dungeon.hero as Hero
    const rat = ratBeside(hero)

    const image = new MirrorImage()
    image.duplicate(hero)
    image.pos = hero.pos
    Actor.add(image)

    expect(image.isAlive()).toBe(true)
    image.attackProc(rat, 5)
    // destroy() takes it off the actor list.
    expect(Actor.allActors().has(image)).toBe(false)
  })
})
