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
import { bindLate } from '@/pixeldungeon/late'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Armor } from '@/pixeldungeon/items/armor/Armor'
import { ClothArmor } from '@/pixeldungeon/items/armor/ClothArmor'
import { LeatherArmor } from '@/pixeldungeon/items/armor/LeatherArmor'
import { MailArmor } from '@/pixeldungeon/items/armor/MailArmor'
import { PlateArmor } from '@/pixeldungeon/items/armor/PlateArmor'
import { ScaleArmor } from '@/pixeldungeon/items/armor/ScaleArmor'
import { Weapon } from '@/pixeldungeon/items/weapon/Weapon'
import { BattleAxe } from '@/pixeldungeon/items/weapon/melee/BattleAxe'
import { Dagger } from '@/pixeldungeon/items/weapon/melee/Dagger'
import { Glaive } from '@/pixeldungeon/items/weapon/melee/Glaive'
import { Knuckles } from '@/pixeldungeon/items/weapon/melee/Knuckles'
import { Longsword } from '@/pixeldungeon/items/weapon/melee/Longsword'
import { Mace } from '@/pixeldungeon/items/weapon/melee/Mace'
import { Quarterstaff } from '@/pixeldungeon/items/weapon/melee/Quarterstaff'
import { ShortSword } from '@/pixeldungeon/items/weapon/melee/ShortSword'
import { Spear } from '@/pixeldungeon/items/weapon/melee/Spear'
import { Sword } from '@/pixeldungeon/items/weapon/melee/Sword'
import { WarHammer } from '@/pixeldungeon/items/weapon/melee/WarHammer'
import { Boomerang } from '@/pixeldungeon/items/weapon/missiles/Boomerang'
import { CurareDart } from '@/pixeldungeon/items/weapon/missiles/CurareDart'
import { Dart } from '@/pixeldungeon/items/weapon/missiles/Dart'
import { IncendiaryDart } from '@/pixeldungeon/items/weapon/missiles/IncendiaryDart'
import { Javelin } from '@/pixeldungeon/items/weapon/missiles/Javelin'
import { Shuriken } from '@/pixeldungeon/items/weapon/missiles/Shuriken'
import { Tamahawk } from '@/pixeldungeon/items/weapon/missiles/Tamahawk'
import { Food } from './food/Food'
import { MysteryMeat } from './food/MysteryMeat'
import { Pasty } from './food/Pasty'
import { Gold } from './Gold'
import { Potion } from './potions/Potion'
import { PotionOfExperience } from './potions/PotionOfExperience'
import { PotionOfFrost } from './potions/PotionOfFrost'
// The kind lists assign each potion its colour and each scroll its rune;
// load them before building one.
import './potions/PotionKinds'
import './scrolls/ScrollKinds'
import './wands/WandKinds'
import './rings/RingKinds'
import { PotionOfHealing } from './potions/PotionOfHealing'
import { PotionOfInvisibility } from './potions/PotionOfInvisibility'
import { PotionOfLevitation } from './potions/PotionOfLevitation'
import { PotionOfLiquidFlame } from './potions/PotionOfLiquidFlame'
import { PotionOfMight } from './potions/PotionOfMight'
import { PotionOfMindVision } from './potions/PotionOfMindVision'
import { PotionOfParalyticGas } from './potions/PotionOfParalyticGas'
import { PotionOfPurity } from './potions/PotionOfPurity'
import { PotionOfStrength } from './potions/PotionOfStrength'
import { PotionOfToxicGas } from './potions/PotionOfToxicGas'
import { Ring } from './rings/Ring'
import { RingOfAccuracy } from './rings/RingOfAccuracy'
import { RingOfDetection } from './rings/RingOfDetection'
import { RingOfElements } from './rings/RingOfElements'
import { RingOfEvasion } from './rings/RingOfEvasion'
import { RingOfHaggler } from './rings/RingOfHaggler'
import { RingOfHaste } from './rings/RingOfHaste'
import { RingOfHerbalism } from './rings/RingOfHerbalism'
import { RingOfMending } from './rings/RingOfMending'
import { RingOfPower } from './rings/RingOfPower'
import { RingOfSatiety } from './rings/RingOfSatiety'
import { RingOfShadows } from './rings/RingOfShadows'
import { RingOfThorns } from './rings/RingOfThorns'
import { Wand } from './wands/Wand'
import { WandOfAmok } from './wands/WandOfAmok'
import { WandOfAvalanche } from './wands/WandOfAvalanche'
import { WandOfBlink } from './wands/WandOfBlink'
import { WandOfDisintegration } from './wands/WandOfDisintegration'
import { WandOfFirebolt } from './wands/WandOfFirebolt'
import { WandOfFlock } from './wands/WandOfFlock'
import { WandOfLightning } from './wands/WandOfLightning'
import { WandOfMagicMissile } from './wands/WandOfMagicMissile'
import { WandOfPoison } from './wands/WandOfPoison'
import { WandOfReach } from './wands/WandOfReach'
import { WandOfRegrowth } from './wands/WandOfRegrowth'
import { WandOfSlowness } from './wands/WandOfSlowness'
import { WandOfTeleportation } from './wands/WandOfTeleportation'
import { Scroll } from './scrolls/Scroll'
import { ScrollOfChallenge } from './scrolls/ScrollOfChallenge'
import { ScrollOfEnchantment } from './scrolls/ScrollOfEnchantment'
import { ScrollOfIdentify } from './scrolls/ScrollOfIdentify'
import { ScrollOfLullaby } from './scrolls/ScrollOfLullaby'
import { ScrollOfMagicMapping } from './scrolls/ScrollOfMagicMapping'
import { ScrollOfMirrorImage } from './scrolls/ScrollOfMirrorImage'
import { ScrollOfPsionicBlast } from './scrolls/ScrollOfPsionicBlast'
import { ScrollOfRecharging } from './scrolls/ScrollOfRecharging'
import { ScrollOfRemoveCurse } from './scrolls/ScrollOfRemoveCurse'
import { ScrollOfTeleportation } from './scrolls/ScrollOfTeleportation'
import { ScrollOfTerror } from './scrolls/ScrollOfTerror'
import { ScrollOfUpgrade } from './scrolls/ScrollOfUpgrade'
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
 * Rolls random items.
 *
 * PARTIAL PORT — vertical slice. Weapons, armour, gold, potions, scrolls,
 * wands, rings, seeds and food are real; the misc package is not ported, so
 * that category carries no classes and rolling it throws.
 */
export class Generator {
  private static readonly tables: Record<Category, CategoryTable> = {
    WEAPON: {
      prob: 15,
      superClass: Weapon,
      // The short sword, the dart and the boomerang are starting kit only:
      // weight 0, never found.
      classes: [
        Dagger,
        Knuckles,
        Quarterstaff,
        Spear,
        Mace,
        Sword,
        Longsword,
        BattleAxe,
        WarHammer,
        Glaive,
        ShortSword,
        Dart,
        Javelin,
        IncendiaryDart,
        CurareDart,
        Shuriken,
        Boomerang,
        Tamahawk,
      ],
      probs: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 0, 1],
    },
    ARMOR: {
      prob: 10,
      superClass: Armor,
      classes: [ClothArmor, LeatherArmor, MailArmor, ScaleArmor, PlateArmor],
      probs: [1, 1, 1, 1, 1],
    },
    POTION: {
      prob: 50,
      superClass: Potion,
      // Strength and might are 0: the level spawns those on a quota.
      classes: [
        PotionOfHealing,
        PotionOfExperience,
        PotionOfToxicGas,
        PotionOfParalyticGas,
        PotionOfLiquidFlame,
        PotionOfLevitation,
        PotionOfStrength,
        PotionOfMindVision,
        PotionOfPurity,
        PotionOfInvisibility,
        PotionOfMight,
        PotionOfFrost,
      ],
      probs: [45, 4, 15, 10, 15, 10, 0, 20, 12, 10, 0, 10],
    },
    SCROLL: {
      prob: 40,
      superClass: Scroll,
      // Upgrade is 0: the level spawns those on a quota.
      classes: [
        ScrollOfIdentify,
        ScrollOfTeleportation,
        ScrollOfRemoveCurse,
        ScrollOfRecharging,
        ScrollOfMagicMapping,
        ScrollOfChallenge,
        ScrollOfTerror,
        ScrollOfLullaby,
        ScrollOfPsionicBlast,
        ScrollOfMirrorImage,
        ScrollOfUpgrade,
        ScrollOfEnchantment,
      ],
      probs: [30, 10, 15, 10, 15, 12, 8, 8, 4, 6, 0, 1],
    },
    WAND: {
      prob: 4,
      superClass: Wand,
      // Magic missile is 0 upstream too -- it is the mage's own wand.
      //
      // The two wands whose effects are not ported are 0 here as well, so
      // they cannot drop and then throw when zapped. Upstream's full row is
      //   10, 10, 15, 6, 10, 11, 15, 10, 6, 10, 0, 5, 5
      // in the order below; restoring a wand means restoring its number.
      // Only regrowth and flock are still held back.
      classes: [
        WandOfTeleportation,
        WandOfSlowness,
        WandOfFirebolt,
        WandOfRegrowth,
        WandOfPoison,
        WandOfBlink,
        WandOfLightning,
        WandOfAmok,
        WandOfReach,
        WandOfFlock,
        WandOfMagicMissile,
        WandOfDisintegration,
        WandOfAvalanche,
      ],
      probs: [10, 10, 15, 0, 10, 11, 15, 10, 6, 0, 0, 5, 5],
    },
    RING: {
      prob: 2,
      superClass: Ring,
      // Haggler and thorns are 0 upstream too: the thief drops the one, and
      // the other is placed, never rolled.
      classes: [
        RingOfMending,
        RingOfDetection,
        RingOfShadows,
        RingOfPower,
        RingOfHerbalism,
        RingOfAccuracy,
        RingOfEvasion,
        RingOfSatiety,
        RingOfHaste,
        RingOfElements,
        RingOfHaggler,
        RingOfThorns,
      ],
      probs: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0],
    },
    // Filled by plants/PlantKinds, which registry side-imports. Generator
    // cannot import the seeds itself: Seed extends Item, Plant needs Buff, and
    // Generator sits inside Actor's own import graph (Actor -> Mob ->
    // Generator), so the import would evaluate Buff before Actor exists.
    SEED: { prob: 5, superClass: null, classes: [], probs: [] },
    FOOD: {
      // 0: food is never rolled at random; each level spawns one on a quota.
      prob: 0,
      superClass: Food,
      classes: [Food, Pasty, MysteryMeat],
      probs: [4, 1, 0],
    },
    GOLD: { prob: 50, superClass: Gold, classes: [Gold], probs: [1] },
    MISC: { prob: 5, superClass: Item, classes: [], probs: [] },
  }

  /**
   * Fills one category's row from outside.
   *
   * No upstream counterpart: upstream lists every class inside Generator. The
   * seeds cannot be listed here, because Seed extends Item and Plant needs
   * Buff while Generator sits inside Actor's own import graph (Actor -> Mob ->
   * Generator) -- importing them would evaluate Buff before Actor exists.
   * plants/PlantKinds calls this instead, and registry loads it at startup.
   */
  public static fillCategory(
    category: Category,
    superClass: AbstractType<Item>,
    classes: NoArgType<Item>[],
    probs: number[],
  ): void {
    const table = Generator.tables[category]
    table.superClass = superClass
    table.classes = classes
    table.probs = probs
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

    // PARTIAL PORT — wands, rings, seeds and the misc items have no classes
    // yet, and the special-room painters ask for those categories by name. A
    // throw here would fail nearly every level generation, so the roll falls
    // through to a category that does exist, as `randomCategory` already does.
    // The room still gets a prize; it is the wrong kind of prize.
    if (!Generator.isPorted(cat)) {
      skipped(`Generator.random(${cat}) (that item package is not ported) — rolling another category`)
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
      skipped('Generator.random skips the categories whose items are not ported')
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
