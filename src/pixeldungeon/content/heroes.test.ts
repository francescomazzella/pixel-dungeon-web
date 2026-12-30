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

// Hero classes as data: upstream's four, changed by a mod, and a mod's own.

import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import '@/pixeldungeon/registry'
import { registerClass, typeForName } from '@/java/registry'
import { Bundle } from '@/watabou/utils/Bundle'
import { Random } from '@/watabou/utils/Random'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses, type HeroClass } from '@/pixeldungeon/actors/hero/HeroClass'
import { HeroSubClasses } from '@/pixeldungeon/actors/hero/HeroSubClass'
import { Badges } from '@/pixeldungeon/Badges'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Record } from '@/pixeldungeon/Rankings'
import { Statistics } from '@/pixeldungeon/Statistics'
import { Generator } from '@/pixeldungeon/items/Generator'
import { TomeOfMastery } from '@/pixeldungeon/items/TomeOfMastery'
import { WarriorArmor } from '@/pixeldungeon/items/armor/WarriorArmor'
import { ClassArmor } from '@/pixeldungeon/items/armor/ClassArmor'
import { EquipableItem } from '@/pixeldungeon/items/EquipableItem'
import { Potion } from '@/pixeldungeon/items/potions/Potion'
import { Scroll } from '@/pixeldungeon/items/scrolls/Scroll'
import { WandOfMagicMissile } from '@/pixeldungeon/items/wands/WandOfMagicMissile'
import { Sword } from '@/pixeldungeon/items/weapon/melee/Sword'
import { Dart } from '@/pixeldungeon/items/weapon/missiles/Dart'
import { Level } from '@/pixeldungeon/levels/Level'
import { QuickSlot } from '@/pixeldungeon/ui/QuickSlot'
import { Content } from './Content'
import { FORMAT, ModError, Mods, type ModDef } from './Mods'

function newHero(cl: HeroClass): Hero {
  Actor.clear()
  Dungeon.depth = 1
  Statistics.deepestFloor = 1
  Dungeon.challenges = 0
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)
  Generator.reset()
  Potion.initColors()
  Scroll.initLabels()
  QuickSlot.primaryValue = null
  const hero = new Hero()
  Dungeon.hero = hero
  HeroClasses.initHero(cl, hero)
  return hero
}

const mod = (more: Partial<ModDef>): ModDef => ({ format: FORMAT, id: 'kn', name: 'Knights', ...more })

const KNIGHT: ModDef = mod({
  heroClasses: {
    'kn:Knight': {
      title: 'knight',
      perks: ['Knights start with a sword.', 'Knights throw darts well.'],
      sprite: 'warrior.png',
      weapon: 'items.weapon.melee.Sword',
      classArmor: 'items.armor.WarriorArmor',
      str: 2,
      items: [
        { item: 'items.food.Food' },
        { item: 'items.bags.Keyring' },
        { item: 'items.weapon.missiles.Dart', quantity: 5 },
      ],
      quickslot: 'items.weapon.missiles.Dart',
      subclasses: ['GLADIATOR', 'kn:Paladin'],
      traits: ['marksman', 'throwsWeapons'],
    },
  },
  subclasses: {
    'kn:Paladin': { title: 'paladin', desc: 'The _Paladin_ is valiant.', buff: 'kn:Valor' },
  },
})

class Valor extends Buff {}

const gameImage = Mods.gameImage
beforeEach(() => {
  Mods.gameImage = (name) => /^(warrior|mage|rogue|ranger)\.png$/.test(name)
  if (typeForName('kn:Valor') === undefined) {
    registerClass('kn:Valor', Valor)
  }
  Random.pushGenerator(5)
})

afterEach(() => {
  Random.popGenerator()
  Mods.gameImage = gameImage
  Content.reset()
  Mods.resetForTests()
  Dungeon.hero = null
})

describe('hero classes as data', () => {
  it('adds a class a mod names: kit, stats, traits, files and subclasses', async () => {
    await Mods.apply(KNIGHT)
    expect(HeroClasses.all()).toEqual(['WARRIOR', 'MAGE', 'ROGUE', 'HUNTRESS', 'kn:Knight'])
    const hero = newHero('kn:Knight')
    expect(HeroClasses.title('kn:Knight')).toBe('knight')
    expect(HeroClasses.perks('kn:Knight')).toHaveLength(2)
    expect(hero.STR).toBe(12)
    expect(hero.belongings.weapon).toBeInstanceOf(Sword)
    expect(hero.belongings.backpack.items.find((i) => i instanceof Dart)?.getQuantity()).toBe(5)
    expect(QuickSlot.primaryValue).toBe(Dart)
    expect(Dungeon.gameFile('kn:Knight')).toBe('kn-knight.dat')

    // Its traits: it throws as a huntress does, and can hold darts ready.
    const dart = new Dart()
    const warrior = newHero('WARRIOR')
    const knight = newHero('kn:Knight')
    expect(dart.acuracyFactor(knight)).toBeGreaterThan(dart.acuracyFactor(warrior))
    expect(dart.actions(knight)).toContain(EquipableItem.AC_EQUIP)
    expect(dart.actions(warrior)).not.toContain(EquipableItem.AC_EQUIP)

    // The warrior's armour fits it; the armour kit makes it one.
    const armor = ClassArmor.upgrade(knight, knight.belongings.armor!)
    expect(armor).toBeInstanceOf(WarriorArmor)

    // A subclass of its own brings its buff when chosen.
    expect(HeroClasses.subclasses('kn:Knight')).toEqual(['GLADIATOR', 'kn:Paladin'])
    expect(HeroSubClasses.title('kn:Paladin')).toBe('paladin')
    const tome = new TomeOfMastery()
    tome.collect(knight.belongings.backpack)
    ;(TomeOfMastery as unknown as { curUser: Hero }).curUser = knight
    tome.choose('kn:Paladin')
    expect(knight.subClass).toBe('kn:Paladin')
    expect(knight.buff(Valor)).not.toBeNull()
  })

  it('saves a mod class and subclass, and badges and rankings take it', async () => {
    await Mods.apply(KNIGHT)
    const hero = newHero('kn:Knight')
    hero.subClass = 'kn:Paladin'
    const b = new Bundle()
    hero.storeInBundle(b)
    const back = new Hero()
    back.restoreFromBundle(Bundle.read(b.toString())!)
    expect(back.heroClass).toBe('kn:Knight')
    expect(back.subClass).toBe('kn:Paladin')

    // No class badge of its own: winning with it still counts as winning.
    expect(() => Badges.validateVictory()).not.toThrow()
    expect(HeroClasses.masteryBadge('kn:Knight')).toBeNull()

    // A record outlives the mod that made its class.
    const rec = new Record()
    rec.heroClass = 'kn:Knight'
    const rb = new Bundle()
    rec.storeInBundle(rb)
    Content.reset()
    const old = new Record()
    old.restoreFromBundle(Bundle.read(rb.toString())!)
    expect(old.heroClass).toBe('kn:Knight')
    expect(HeroClasses.icon(old.heroClass)).toBe('WARRIOR')
  })

  it("changes upstream's classes: a trait given, a kit replaced", async () => {
    expect(new WandOfMagicMissile().actions(newHero('WARRIOR'))).not.toContain(EquipableItem.AC_EQUIP)
    await Mods.apply(
      mod({
        heroClasses: {
          WARRIOR: { traits: ['wands', 'eatHeals'], weapon: 'items.weapon.melee.Sword', str: 0 },
        },
      }),
    )
    const hero = newHero('WARRIOR')
    expect(new WandOfMagicMissile().actions(hero)).toContain(EquipableItem.AC_EQUIP)
    expect(hero.belongings.weapon).toBeInstanceOf(Sword)
    expect(hero.STR).toBe(10)
    // Throwing badly was a trait it no longer has.
    expect(new Dart().acuracyFactor(hero)).toBeGreaterThan(new Dart().acuracyFactor(newHero('MAGE')) - 1e-9)
  })

  it('refuses classes that name what is not there', () => {
    const bad = (more: Partial<ModDef>): string => {
      try {
        Mods.check(mod(more))
        return 'accepted'
      } catch (e) {
        expect(e).toBeInstanceOf(ModError)
        return (e as Error).message
      }
    }
    const knight = KNIGHT.heroClasses!['kn:Knight']!
    const { title: _, ...untitled } = knight
    const subs = KNIGHT.subclasses
    expect(bad({ heroClasses: { Knight: knight }, subclasses: subs })).toMatch(
      /a new one is named "kn:Knight"/,
    )
    expect(bad({ heroClasses: { 'kn:Knight': untitled }, subclasses: subs })).toMatch(/needs a title/)
    expect(
      bad({ heroClasses: { 'kn:Knight': { ...knight, weapon: 'items.Nothing' } }, subclasses: subs }),
    ).toMatch(/no item "items.Nothing"/)
    expect(
      bad({
        heroClasses: { 'kn:Knight': { ...knight, classArmor: 'items.armor.PlateArmor' } },
        subclasses: subs,
      }),
    ).toMatch(/not a class armour/)
    expect(
      bad({ heroClasses: { 'kn:Knight': { ...knight, traits: ['flying'] as never } }, subclasses: subs }),
    ).toMatch(/traits/)
    expect(bad({ heroClasses: { 'kn:Knight': knight } })).toMatch(/no subclass "kn:Paladin"/)
    expect(
      bad({
        heroClasses: { 'kn:Knight': { ...knight, subclasses: ['GLADIATOR', 'GLADIATOR'] } },
        subclasses: subs,
      }),
    ).toMatch(/twice/)
    expect(
      bad({
        heroClasses: { 'kn:Knight': { ...knight, quickslot: 'items.weapon.missiles.Javelin' } },
        subclasses: subs,
      }),
    ).toMatch(/quickslot must hold one of its items/)
    expect(
      bad({ heroClasses: { 'kn:Knight': { ...knight, mastery: 'MASTERY_KNIGHT' } }, subclasses: subs }),
    ).toMatch(/no badge "MASTERY_KNIGHT"/)
    expect(
      bad({ heroClasses: { 'kn:Knight': { ...knight, sprite: 'knight.png' } }, subclasses: subs }),
    ).toMatch(/no image "knight.png"/)
    expect(bad({ subclasses: { 'kn:Paladin': { ...subs!['kn:Paladin']!, buff: 'items.Gold' } } })).toMatch(
      /not a buff/,
    )
    expect(bad({ subclasses: { 'kn:Paladin': { title: 'paladin' } } })).toMatch(/needs a title and a desc/)
    expect(bad(KNIGHT)).toBe('accepted')
    expect(bad({ heroClasses: { MAGE: { str: 1 } } })).toBe('accepted')
  })
})
