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

import { INT_MAX, type AbstractType, type NoArgType } from '@/java/lang'
import { skipped } from '@/java/notPorted'
import { Random } from '@/watabou/utils/Random'
// The item modules below load for the classes content/loot.ts names, in the
// order Generator always loaded them.
import { registrySize } from '@/java/registry'
import { Content } from '@/pixeldungeon/content/Content'
import { bindLate } from '@/pixeldungeon/late'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Armor } from '@/pixeldungeon/items/armor/Armor'
import '@/pixeldungeon/items/armor/ClothArmor'
import '@/pixeldungeon/items/armor/LeatherArmor'
import '@/pixeldungeon/items/armor/MailArmor'
import '@/pixeldungeon/items/armor/PlateArmor'
import '@/pixeldungeon/items/armor/ScaleArmor'
import { Weapon } from '@/pixeldungeon/items/weapon/Weapon'
import '@/pixeldungeon/items/weapon/melee/BattleAxe'
import '@/pixeldungeon/items/weapon/melee/Dagger'
import '@/pixeldungeon/items/weapon/melee/Glaive'
import '@/pixeldungeon/items/weapon/melee/Knuckles'
import '@/pixeldungeon/items/weapon/melee/Longsword'
import '@/pixeldungeon/items/weapon/melee/Mace'
import '@/pixeldungeon/items/weapon/melee/Quarterstaff'
import '@/pixeldungeon/items/weapon/melee/ShortSword'
import '@/pixeldungeon/items/weapon/melee/Spear'
import '@/pixeldungeon/items/weapon/melee/Sword'
import '@/pixeldungeon/items/weapon/melee/WarHammer'
import '@/pixeldungeon/items/weapon/missiles/Boomerang'
import '@/pixeldungeon/items/weapon/missiles/CurareDart'
import '@/pixeldungeon/items/weapon/missiles/Dart'
import '@/pixeldungeon/items/weapon/missiles/IncendiaryDart'
import '@/pixeldungeon/items/weapon/missiles/Javelin'
import '@/pixeldungeon/items/weapon/missiles/Shuriken'
import '@/pixeldungeon/items/weapon/missiles/Tamahawk'
import './food/Food'
import './food/MysteryMeat'
import './food/Pasty'
import './Gold'
import './potions/Potion'
import './potions/PotionOfExperience'
import './potions/PotionOfFrost'
// The kind lists assign each potion its colour and each scroll its rune;
// load them before building one.
import './potions/PotionKinds'
import './scrolls/ScrollKinds'
import './wands/WandKinds'
import './rings/RingKinds'
import './potions/PotionOfHealing'
import './potions/PotionOfInvisibility'
import './potions/PotionOfLevitation'
import './potions/PotionOfLiquidFlame'
import './potions/PotionOfMight'
import './potions/PotionOfMindVision'
import './potions/PotionOfParalyticGas'
import './potions/PotionOfPurity'
import './potions/PotionOfStrength'
import './potions/PotionOfToxicGas'
import './rings/Ring'
import './rings/RingOfAccuracy'
import './rings/RingOfDetection'
import './rings/RingOfElements'
import './rings/RingOfEvasion'
import './rings/RingOfHaggler'
import './rings/RingOfHaste'
import './rings/RingOfHerbalism'
import './rings/RingOfMending'
import './rings/RingOfPower'
import './rings/RingOfSatiety'
import './rings/RingOfShadows'
import './rings/RingOfThorns'
import './wands/Wand'
import './wands/WandOfAmok'
import './wands/WandOfAvalanche'
import './wands/WandOfBlink'
import './wands/WandOfDisintegration'
import './wands/WandOfFirebolt'
import './wands/WandOfFlock'
import './wands/WandOfLightning'
import './wands/WandOfMagicMissile'
import './wands/WandOfPoison'
import './wands/WandOfReach'
import './wands/WandOfRegrowth'
import './wands/WandOfSlowness'
import './wands/WandOfTeleportation'
import './scrolls/Scroll'
import './scrolls/ScrollOfChallenge'
import './scrolls/ScrollOfEnchantment'
import './scrolls/ScrollOfIdentify'
import './scrolls/ScrollOfLullaby'
import './scrolls/ScrollOfMagicMapping'
import './scrolls/ScrollOfMirrorImage'
import './scrolls/ScrollOfPsionicBlast'
import './scrolls/ScrollOfRecharging'
import './scrolls/ScrollOfRemoveCurse'
import './scrolls/ScrollOfTeleportation'
import './scrolls/ScrollOfTerror'
import './scrolls/ScrollOfUpgrade'
import { Item } from './Item'

/** Upstream `Generator.Category`, in declaration order — `order()` sorts the pack by it. */
export const CATEGORIES = [
  'WEAPON',
  'ARMOR',
  'POTION',
  'SCROLL',
  'WAND',
  'RING',
  'SEED',
  'FOOD',
  'GOLD',
  'MISC',
] as const

export type Category = (typeof CATEGORIES)[number]

interface CategoryTable {
  /** How likely this category is, before the halving each roll applies. */
  prob: number
  /** The class every member of the category extends; `order()` tests against it. */
  superClass: AbstractType<Item> | null
  classes: NoArgType<Item>[]
  probs: number[]
}

/**
 * Rolls random items. The rows are content (content/loot.ts); the rolls are
 * upstream's.
 */
export class Generator {
  private static resolved: Record<Category, CategoryTable> | null = null
  private static resolvedKey = ''

  /**
   * The rows, built from content (content/loot.ts), and rebuilt whenever
   * that changes (a mod laid over it) or more classes load. A class not
   * loaded drops out of its row, as an unported row once did: a test that
   * loads only part of the game rolls from the rest. Mods are checked whole
   * when they load.
   */
  private static get tables(): Record<Category, CategoryTable> {
    const key = Content.version + '/' + registrySize()
    if (Generator.resolved === null || Generator.resolvedKey !== key) {
      const tables = {} as Record<Category, CategoryTable>
      for (const category of CATEGORIES) {
        const def = Content.lootCategory(category)
        const items = def.items.filter(([, id]) => Content.hasClass(id))
        tables[category] = {
          prob: def.prob,
          superClass:
            def.superClass !== null && Content.hasClass(def.superClass)
              ? Content.classOf<AbstractType<Item>>(def.superClass)
              : null,
          classes: items.map(([, id]) => Content.classOf<NoArgType<Item>>(id)),
          probs: items.map(([weight]) => weight),
        }
      }
      Generator.resolved = tables
      Generator.resolvedKey = key
    }
    return Generator.resolved
  }

  private static categoryProbs = new Map<Category, number>()

  public static reset(): void {
    for (const category of CATEGORIES) {
      Generator.categoryProbs.set(category, Generator.tables[category].prob)
    }
  }

  /**
   * Upstream's `order( Item )`, which sorts the backpack: the index of the first
   * category the item belongs to.
   */
  public static order(item: Item): number {
    for (let i = 0; i < CATEGORIES.length; i++) {
      const superClass = Generator.tables[CATEGORIES[i]].superClass
      if (superClass !== null && item instanceof superClass) {
        return i
      }
    }

    return item.asBag() !== null ? INT_MAX : INT_MAX - 1
  }

  /** Upstream `random()`, `random( Category )` and `random( Class )` in one. */
  public static random(what?: Category | NoArgType<Item>): Item {
    if (what === undefined) {
      if (Generator.categoryProbs.size === 0) {
        Generator.reset()
      }
      return Generator.random(Generator.randomCategory())
    }

    if (typeof what !== 'string') {
      return new what().random()
    }

    const cat = what
    const table = Generator.tables[cat]

    // A guard: every row is filled once registry has loaded. A row still empty
    // -- a module missing from the registry -- falls through to another
    // category with a warning, since a throw here would fail level generation.
    if (!Generator.isPorted(cat)) {
      skipped(`Generator.random(${cat}) (its row is empty) — rolling another category`)
      return Generator.random()
    }

    Generator.categoryProbs.set(cat, (Generator.categoryProbs.get(cat) ?? table.prob) / 2)

    switch (cat) {
      case 'ARMOR':
        return Generator.randomArmor()
      case 'WEAPON':
        return Generator.randomWeapon()
      default:
        return new table.classes[Random.chances(table.probs)]().random()
    }
  }

  /**
   * Whether this category has any item classes behind it. No upstream
   * counterpart — upstream's tables are always full.
   */
  private static isPorted(cat: Category): boolean {
    return Generator.tables[cat].classes.length > 0 || cat === 'WEAPON' || cat === 'ARMOR'
  }

  private static randomCategory(): Category {
    const categories = [...CATEGORIES].filter((cat) => Generator.isPorted(cat))
    if (categories.length < CATEGORIES.length) {
      skipped('Generator.random skips the categories whose rows are empty')
    }

    const chances = categories.map((cat) => Generator.categoryProbs.get(cat) ?? 0)
    return categories[Random.chances(chances)]
  }

  /** Rolls two and keeps the one closer to the strength the hero can expect. */
  public static randomArmor(): Armor {
    const curStr = Hero.STARTING_STR + Dungeon.potionOfStrength

    const table = Generator.tables.ARMOR
    const a1 = new table.classes[Random.chances(table.probs)]() as Armor
    const a2 = new table.classes[Random.chances(table.probs)]() as Armor

    a1.random()
    a2.random()

    return Math.abs(curStr - a1.STR) < Math.abs(curStr - a2.STR) ? a1 : a2
  }

  public static randomWeapon(): Weapon {
    const curStr = Hero.STARTING_STR + Dungeon.potionOfStrength

    const table = Generator.tables.WEAPON
    const w1 = new table.classes[Random.chances(table.probs)]() as Weapon
    const w2 = new table.classes[Random.chances(table.probs)]() as Weapon

    w1.random()
    w2.random()

    return Math.abs(curStr - w1.STR) < Math.abs(curStr - w2.STR) ? w1 : w2
  }
}

// Item sorts the backpack through `late`; see late.ts.
bindLate('Generator', Generator)
