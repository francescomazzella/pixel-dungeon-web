/*
 * Pixel Dungeon
 * Copyright (C) 2012-2015 Oleg Dolya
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
import { PotionOfStrength } from '@/pixeldungeon/items/potions/PotionOfStrength'
import { Boomerang } from '@/pixeldungeon/items/weapon/missiles/Boomerang'
import { Dart } from '@/pixeldungeon/items/weapon/missiles/Dart'
import { type Badge, Badges } from '@/pixeldungeon/Badges'
import { Food } from '@/pixeldungeon/items/food/Food'
import { Keyring } from '@/pixeldungeon/items/bags/Keyring'
import { Assets } from '@/pixeldungeon/Assets'
import { bindLate, late } from '@/pixeldungeon/late'
import { ClothArmor } from '@/pixeldungeon/items/armor/ClothArmor'
import { Dagger } from '@/pixeldungeon/items/weapon/melee/Dagger'
import { RingOfShadows } from '@/pixeldungeon/items/rings/RingOfShadows'
import { ScrollOfMagicMapping } from '@/pixeldungeon/items/scrolls/ScrollOfMagicMapping'
import { WandOfMagicMissile } from '@/pixeldungeon/items/wands/WandOfMagicMissile'
import { ScrollOfIdentify } from '@/pixeldungeon/items/scrolls/ScrollOfIdentify'
import { QuickSlot } from '@/pixeldungeon/ui/QuickSlot'
import { Knuckles } from '@/pixeldungeon/items/weapon/melee/Knuckles'
import { ShortSword } from '@/pixeldungeon/items/weapon/melee/ShortSword'
import type { Hero } from './Hero'
import type { Bundle } from '@/watabou/utils/Bundle'

/** Upstream `HeroClass`, in declaration order — the order `ordinal()` and saves use. */
export const HERO_CLASSES = ['WARRIOR', 'MAGE', 'ROGUE', 'HUNTRESS'] as const

export type HeroClass = (typeof HERO_CLASSES)[number]

/**
 * PARTIAL PORT — vertical slice.
 *
 * Upstream is an enum with methods; here the enum is a string union and the
 * methods are statics taking the value.
 *
 * PARTIAL PORT — vertical slice: each class is armed, armoured, fed and given a
 * keyring, but the darts, wand, ring and starting scrolls of `initCommon` and the class
 * initialisers need the item packages that are not ported yet.
 */
export class HeroClasses {
  private constructor() {}

  public static initHero(cl: HeroClass, hero: Hero): void {
    hero.heroClass = cl

    HeroClasses.initCommon(hero)

    switch (cl) {
      case 'WARRIOR':
        HeroClasses.initWarrior(hero)
        break
      case 'MAGE':
        HeroClasses.initMage(hero)
        break
      case 'ROGUE':
        HeroClasses.initRogue(hero)
        break
      case 'HUNTRESS':
        HeroClasses.initHuntress(hero)
        break
    }

    if (Badges.isUnlocked(HeroClasses.masteryBadge(cl))) {
      new late.TomeOfMastery().collect(hero.belongings.backpack)
    }

    hero.updateAwareness()
  }

  private static initCommon(hero: Hero): void {
    hero.belongings.armor = new ClothArmor()
    hero.belongings.armor.identify()

    // Upstream collects into Dungeon.hero's pack, which is this hero's.
    new Food().identify().collect(hero.belongings.backpack)
    new Keyring().collect(hero.belongings.backpack)
  }

  private static initWarrior(hero: Hero): void {
    hero.STR = hero.STR + 1

    hero.belongings.weapon = new ShortSword()
    hero.belongings.weapon.identify()
    new Dart(8).identify().collect(hero.belongings.backpack)

    // The class, not one stack: whatever darts he holds fill the slot.
    QuickSlot.primaryValue = Dart

    new PotionOfStrength().setKnown()
  }

  private static initMage(hero: Hero): void {
    hero.belongings.weapon = new Knuckles()
    hero.belongings.weapon.identify()

    const wand = new WandOfMagicMissile()
    wand.identify().collect(hero.belongings.backpack)

    QuickSlot.primaryValue = wand

    new ScrollOfIdentify().setKnown()
  }

  private static initRogue(hero: Hero): void {
    hero.belongings.weapon = new Dagger()
    hero.belongings.weapon.identify()

    const ring = new RingOfShadows()
    ring.upgrade()
    ring.identify()
    hero.belongings.ring1 = ring
    ring.activate(hero)

    new Dart(8).identify().collect(hero.belongings.backpack)

    QuickSlot.primaryValue = Dart

    new ScrollOfMagicMapping().setKnown()
  }

  private static initHuntress(hero: Hero): void {
    hero.HP = hero.HT -= 5

    hero.belongings.weapon = new Dagger()
    hero.belongings.weapon.identify()

    const boomerang = new Boomerang()
    boomerang.identify().collect(hero.belongings.backpack)

    QuickSlot.primaryValue = boomerang
  }

  /** The badge that unlocks this class's Tome of Mastery. */
  public static masteryBadge(cl: HeroClass): Badge {
    switch (cl) {
      case 'WARRIOR':
        return 'MASTERY_WARRIOR'
      case 'MAGE':
        return 'MASTERY_MAGE'
      case 'ROGUE':
        return 'MASTERY_ROGUE'
      case 'HUNTRESS':
        return 'MASTERY_HUNTRESS'
    }
  }

  public static title(cl: HeroClass): string {
    switch (cl) {
      case 'WARRIOR':
        return 'warrior'
      case 'MAGE':
        return 'mage'
      case 'ROGUE':
        return 'rogue'
      case 'HUNTRESS':
        return 'huntress'
    }
  }

  public static readonly WAR_PERKS: readonly string[] = [
    'Warriors start with 11 points of Strength.',
    'Warriors start with a unique short sword. This sword can be later "reforged" to upgrade another melee weapon.',
    'Warriors are less proficient with missile weapons.',
    'Any piece of food restores some health when eaten.',
    'Potions of Strength are identified from the beginning.',
  ]

  public static readonly MAG_PERKS: readonly string[] = [
    'Mages start with a unique Wand of Magic Missile. This wand can be later "disenchanted" to upgrade another wand.',
    'Mages recharge their wands faster.',
    'When eaten, any piece of food restores 1 charge for all wands in the inventory.',
    'Mages can use wands as a melee weapon.',
    'Scrolls of Identify are identified from the beginning.',
  ]

  public static readonly ROG_PERKS: readonly string[] = [
    'Rogues start with a Ring of Shadows+1.',
    'Rogues identify a type of a ring on equipping it.',
    'Rogues are proficient with light armor, dodging better while wearing one.',
    'Rogues are proficient in detecting hidden doors and traps.',
    'Rogues can go without food longer.',
    'Scrolls of Magic Mapping are identified from the beginning.',
  ]

  public static readonly HUN_PERKS: readonly string[] = [
    'Huntresses start with 15 points of Health.',
    'Huntresses start with a unique upgradeable boomerang.',
    'Huntresses are proficient with missile weapons and get a damage bonus for excessive strength when using them.',
    'Huntresses gain more health from dewdrops.',
    'Huntresses sense neighbouring monsters even if they are hidden behind obstacles.',
  ]

  /** What the class-description window lists. */
  public static perks(cl: HeroClass): readonly string[] {
    switch (cl) {
      case 'WARRIOR':
        return HeroClasses.WAR_PERKS
      case 'MAGE':
        return HeroClasses.MAG_PERKS
      case 'ROGUE':
        return HeroClasses.ROG_PERKS
      case 'HUNTRESS':
        return HeroClasses.HUN_PERKS
    }
  }

  public static spritesheet(cl: HeroClass): string {
    switch (cl) {
      case 'WARRIOR':
        return Assets.WARRIOR
      case 'MAGE':
        return Assets.MAGE
      case 'ROGUE':
        return Assets.ROGUE
      case 'HUNTRESS':
        return Assets.HUNTRESS
    }
  }

  public static ordinal(cl: HeroClass): number {
    return HERO_CLASSES.indexOf(cl)
  }

  private static readonly CLASS = 'class'

  /** Upstream `heroClass.storeInBundle( bundle )`. */
  public static storeInBundle(cl: HeroClass, bundle: Bundle): void {
    bundle.put(HeroClasses.CLASS, cl)
  }

  /** Upstream throws on an unknown name (valueOf); an empty one means ROGUE. */
  public static restoreInBundle(bundle: Bundle): HeroClass {
    const value = bundle.getString(HeroClasses.CLASS)
    if (value.length === 0) {
      return 'ROGUE'
    }
    if (!(HERO_CLASSES as readonly string[]).includes(value)) {
      throw new Error(`HeroClass.valueOf: no class "${value}"`)
    }
    return value as HeroClass
  }
}

// HeroSprite reaches HeroClasses through `late`; see late.ts.
bindLate('HeroClasses', HeroClasses)
