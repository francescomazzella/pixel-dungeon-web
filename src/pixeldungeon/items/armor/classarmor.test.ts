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
import '@/pixeldungeon/registry'
import { Bundle } from '@/watabou/utils/Bundle'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Char } from '@/pixeldungeon/actors/Char'
import { Blindness } from '@/pixeldungeon/actors/buffs/Blindness'
import { Burning } from '@/pixeldungeon/actors/buffs/Burning'
import { Paralysis } from '@/pixeldungeon/actors/buffs/Paralysis'
import { Roots } from '@/pixeldungeon/actors/buffs/Roots'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Rat } from '@/pixeldungeon/actors/mobs/Rat'
import { ArmorKit } from '@/pixeldungeon/items/ArmorKit'
import { Item } from '@/pixeldungeon/items/Item'
import { Level } from '@/pixeldungeon/levels/Level'
import { SewerLevel } from '@/pixeldungeon/levels/SewerLevel'
import type { CellSelectorListener } from '@/pixeldungeon/scenes/CellSelector'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { ClassArmor } from './ClassArmor'
import { HuntressArmor } from './HuntressArmor'
import { MageArmor } from './MageArmor'
import { MailArmor } from './MailArmor'
import { RogueArmor } from './RogueArmor'
import { WarriorArmor } from './WarriorArmor'
import { Stench } from './glyphs/Stench'

function newGame(): Hero {
  Actor.clear()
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
  hero.HT = hero.HP = 30
  return hero
}

/** A straight, see-through, empty line of cells out from the hero. */
function line(hero: Hero, length: number): number[] {
  for (const step of [1, -1, Level.WIDTH, -Level.WIDTH]) {
    const cells: number[] = []
    for (let i = 1; i <= length; i++) {
      const c = hero.pos + step * i
      if (!Level.passable[c] || Level.losBlocking[c] || Actor.findChar(c) !== null) {
        break
      }
      cells.push(c)
    }
    if (cells.length === length) {
      return cells
    }
  }
  throw new Error('no clear line')
}

function heroWithLine(length: number): { hero: Hero; cells: number[] } {
  for (let n = 0; n < 50; n++) {
    const hero = newGame()
    try {
      return { hero, cells: line(hero, length) }
    } catch {
      // another floor
    }
  }
  throw new Error('no floor with a clear line')
}

function ratAt(cell: number): Rat {
  const rat = new Rat()
  rat.pos = cell
  rat.HP = rat.HT = 1000
  rat.dr = () => 0
  Dungeon.level.mobs.add(rat)
  Actor.add(rat)
  return rat
}

/** Wears the armour and uses its special, returning the cell listener if it asks for one. */
function special(hero: Hero, armor: ClassArmor): CellSelectorListener | null {
  hero.belongings.armor = armor
  let listener: CellSelectorListener | null = null
  vi.spyOn(GameScene, 'selectCell').mockImplementation((l) => {
    listener = l
  })
  armor.execute(hero, armor.special())
  return listener
}

/** Everything in a visible range is in the hero's field of view. */
function seeAll(): void {
  Level.fieldOfView.fill(true)
}

beforeAll(() => {
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

beforeEach(() => {
  newGame()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('the armour kit', () => {
  function apply(hero: Hero, kit: ArmorKit, armor: MailArmor): void {
    kit.collect(hero.belongings.backpack)
    ;(Item as unknown as { curUser: Hero }).curUser = hero
    kit.applyTo(armor)
  }

  it('turns worn armour into the class armour, keeping strength, protection and glyph', () => {
    const hero = Dungeon.hero as Hero
    hero.heroClass = 'MAGE'
    const mail = new MailArmor()
    mail.upgradeBy(3)
    mail.inscribe(new Stench())
    hero.belongings.armor = mail
    const kit = new ArmorKit()

    apply(hero, kit, mail)

    const made = hero.belongings.armor
    expect(made).toBeInstanceOf(MageArmor)
    expect(made?.STR).toBe(mail.STR)
    expect(made?.DR()).toBe(mail.DR())
    expect(made?.glyph).toBeInstanceOf(Stench)
    expect(hero.belongings.backpack.items).not.toContain(kit)
  })

  it('swaps carried armour for the class armour in the pack', () => {
    const hero = Dungeon.hero as Hero
    hero.heroClass = 'ROGUE'
    const mail = new MailArmor()
    mail.collect(hero.belongings.backpack)

    apply(hero, new ArmorKit(), mail)

    expect(hero.belongings.backpack.items).not.toContain(mail)
    expect(hero.belongings.getItem(RogueArmor)).not.toBeNull()
  })

  it('keeps a plain armour plain: a null glyph stays null', () => {
    const hero = Dungeon.hero as Hero
    hero.heroClass = 'WARRIOR'
    const mail = new MailArmor()
    hero.belongings.armor = mail
    apply(hero, new ArmorKit(), mail)
    expect(hero.belongings.armor?.glyph).toBeNull()
  })
})

describe('class armour', () => {
  it('keeps its strength and protection through a save', () => {
    const hero = Dungeon.hero as Hero
    hero.heroClass = 'HUNTRESS'
    const mail = new MailArmor()
    mail.upgradeBy(2)
    const made = ClassArmor.upgrade(hero, mail)

    const bundle = new Bundle()
    made.storeInBundle(bundle)
    const again = new HuntressArmor()
    again.restoreFromBundle(bundle)

    expect(again.STR).toBe(made.STR)
    expect(again.DR()).toBe(made.DR())
  })

  it.each([
    ['the warrior suit', WarriorArmor, 'WARRIOR'],
    ['the mage robe', MageArmor, 'MAGE'],
    ['the rogue garb', RogueArmor, 'ROGUE'],
    ['the huntress cloak', HuntressArmor, 'HUNTRESS'],
  ] as const)('%s is worn only by its own class', (_name, Cls, cls) => {
    const hero = Dungeon.hero as Hero
    hero.heroClass = cls === 'WARRIOR' ? 'MAGE' : 'WARRIOR'
    expect(new Cls().doEquip(hero)).toBe(false)
  })

  it('needs to be worn, and at least 3 health, to use its power', () => {
    const hero = Dungeon.hero as Hero
    hero.heroClass = 'MAGE'
    const robe = new MageArmor()
    const warn = vi.spyOn(GLog, 'w')

    robe.execute(hero, robe.special())
    expect(warn).toHaveBeenCalledWith('You need to be wearing this armor to use its special power!')

    hero.belongings.armor = robe
    hero.HP = 2
    robe.execute(hero, robe.special())
    expect(warn).toHaveBeenCalledWith('Your health is too low!')
  })
})

describe('the specials', () => {
  it('a mage’s molten earth burns and roots everything in sight, for a third of his health', () => {
    const { hero, cells } = heroWithLine(3)
    hero.heroClass = 'MAGE'
    const rat = ratAt(cells[2] as number)
    seeAll()

    special(hero, new MageArmor())

    expect(rat.buff(Burning)).not.toBeNull()
    expect(rat.buff(Roots)).not.toBeNull()
    expect(hero.HP).toBe(20)
  })

  it('a warrior leaps, landing short of anyone in the way, and stuns what is round him', () => {
    const { hero, cells } = heroWithLine(4)
    hero.heroClass = 'WARRIOR'
    // A rat at the far end: he lands just short of it, beside it.
    const rat = ratAt(cells[3] as number)

    const leap = special(hero, new WarriorArmor())
    expect(leap).not.toBeNull()
    leap?.onSelect(cells[3] as number)

    expect(hero.pos).toBe(cells[2])
    expect(rat.buff(Paralysis)).not.toBeNull()
    expect(hero.HP).toBe(20)
  })

  it('a rogue’s smoke bomb blinds who can see him, and he jumps', () => {
    const { hero, cells } = heroWithLine(4)
    hero.heroClass = 'ROGUE'
    const rat = ratAt(cells[3] as number)
    seeAll()

    const jump = special(hero, new RogueArmor())
    jump?.onSelect(cells[1] as number)

    expect(hero.pos).toBe(cells[1])
    expect(rat.buff(Blindness)).not.toBeNull()
    expect(rat.state).toBe(rat.WANDERING)
  })

  it('a rogue cannot jump onto someone, and pays nothing for trying', () => {
    const { hero, cells } = heroWithLine(2)
    hero.heroClass = 'ROGUE'
    const rat = ratAt(cells[1] as number)
    seeAll()
    const before = hero.pos

    special(hero, new RogueArmor())?.onSelect(rat.pos)

    expect(hero.pos).toBe(before)
    expect(hero.HP).toBe(30)
  })

  it('a huntress’s blades strike every enemy in sight once, and her turn ends once', () => {
    const { hero, cells } = heroWithLine(3)
    hero.heroClass = 'HUNTRESS'
    const a = ratAt(cells[1] as number)
    const b = ratAt(cells[2] as number)
    seeAll()
    vi.spyOn(Char, 'hit').mockReturnValue(true)
    const attack = vi.spyOn(hero, 'attack')
    const next = vi.spyOn(hero, 'spendAndNext')

    special(hero, new HuntressArmor())

    const struck = attack.mock.calls.map((c) => c[0])
    expect(struck).toContain(a)
    expect(struck).toContain(b)
    expect(next).toHaveBeenCalledTimes(1)
    expect(hero.HP).toBe(20)
  })

  it('a huntress with no enemy in sight is told so, and pays nothing', () => {
    const hero = Dungeon.hero as Hero
    hero.heroClass = 'HUNTRESS'
    for (const mob of [...Dungeon.level.mobs]) {
      Dungeon.level.mobs.delete(mob)
    }
    const warn = vi.spyOn(GLog, 'w')

    special(hero, new HuntressArmor())

    expect(warn).toHaveBeenCalledWith('No enemies in sight')
    expect(hero.HP).toBe(30)
  })
})
