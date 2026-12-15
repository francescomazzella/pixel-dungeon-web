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

import { skipped } from '@/java/notPorted'
import { FileNotFoundError, readFile, writeFile } from '@/java/files'
import { Bundle } from '@/watabou/utils/Bundle'
import { bindLate, late } from './late'
import { GLog } from './utils/GLog'

/** Upstream `Badges.Badge`: [description, image, meta], in declaration order — the order `filtered` sorts by. */
const BADGE_TABLE = {
  MONSTERS_SLAIN_1: ['10 enemies slain', 0, false],
  MONSTERS_SLAIN_2: ['50 enemies slain', 1, false],
  MONSTERS_SLAIN_3: ['150 enemies slain', 2, false],
  MONSTERS_SLAIN_4: ['250 enemies slain', 3, false],
  GOLD_COLLECTED_1: ['100 gold collected', 4, false],
  GOLD_COLLECTED_2: ['500 gold collected', 5, false],
  GOLD_COLLECTED_3: ['2500 gold collected', 6, false],
  GOLD_COLLECTED_4: ['7500 gold collected', 7, false],
  LEVEL_REACHED_1: ['Level 6 reached', 8, false],
  LEVEL_REACHED_2: ['Level 12 reached', 9, false],
  LEVEL_REACHED_3: ['Level 18 reached', 10, false],
  LEVEL_REACHED_4: ['Level 24 reached', 11, false],
  ALL_POTIONS_IDENTIFIED: ['All potions identified', 16, false],
  ALL_SCROLLS_IDENTIFIED: ['All scrolls identified', 17, false],
  ALL_RINGS_IDENTIFIED: ['All rings identified', 18, false],
  ALL_WANDS_IDENTIFIED: ['All wands identified', 19, false],
  ALL_ITEMS_IDENTIFIED: ['All potions, scrolls, rings & wands identified', 35, true],
  BAG_BOUGHT_SEED_POUCH: ['', -1, false],
  BAG_BOUGHT_SCROLL_HOLDER: ['', -1, false],
  BAG_BOUGHT_WAND_HOLSTER: ['', -1, false],
  ALL_BAGS_BOUGHT: ['All bags bought', 23, false],
  DEATH_FROM_FIRE: ['Death from fire', 24, false],
  DEATH_FROM_POISON: ['Death from poison', 25, false],
  DEATH_FROM_GAS: ['Death from toxic gas', 26, false],
  DEATH_FROM_HUNGER: ['Death from hunger', 27, false],
  DEATH_FROM_GLYPH: ['Death from an enchantment', 57, false],
  DEATH_FROM_FALLING: ['Death from falling down', 59, false],
  YASD: ['Death from fire, poison, toxic gas & hunger', 34, true],
  BOSS_SLAIN_1_WARRIOR: ['', -1, false],
  BOSS_SLAIN_1_MAGE: ['', -1, false],
  BOSS_SLAIN_1_ROGUE: ['', -1, false],
  BOSS_SLAIN_1_HUNTRESS: ['', -1, false],
  BOSS_SLAIN_1: ['1st boss slain', 12, false],
  BOSS_SLAIN_2: ['2nd boss slain', 13, false],
  BOSS_SLAIN_3: ['3rd boss slain', 14, false],
  BOSS_SLAIN_4: ['4th boss slain', 15, false],
  BOSS_SLAIN_1_ALL_CLASSES: ['1st boss slain by Warrior, Mage, Rogue & Huntress', 32, true],
  BOSS_SLAIN_3_GLADIATOR: ['', -1, false],
  BOSS_SLAIN_3_BERSERKER: ['', -1, false],
  BOSS_SLAIN_3_WARLOCK: ['', -1, false],
  BOSS_SLAIN_3_BATTLEMAGE: ['', -1, false],
  BOSS_SLAIN_3_FREERUNNER: ['', -1, false],
  BOSS_SLAIN_3_ASSASSIN: ['', -1, false],
  BOSS_SLAIN_3_SNIPER: ['', -1, false],
  BOSS_SLAIN_3_WARDEN: ['', -1, false],
  BOSS_SLAIN_3_ALL_SUBCLASSES: [
    '3rd boss slain by Gladiator, Berserker, Warlock, Battlemage, Freerunner, Assassin, Sniper & Warden',
    33,
    true,
  ],
  RING_OF_HAGGLER: ['Ring of Haggler obtained', 20, false],
  RING_OF_THORNS: ['Ring of Thorns obtained', 21, false],
  STRENGTH_ATTAINED_1: ['13 points of Strength attained', 40, false],
  STRENGTH_ATTAINED_2: ['15 points of Strength attained', 41, false],
  STRENGTH_ATTAINED_3: ['17 points of Strength attained', 42, false],
  STRENGTH_ATTAINED_4: ['19 points of Strength attained', 43, false],
  FOOD_EATEN_1: ['10 pieces of food eaten', 44, false],
  FOOD_EATEN_2: ['20 pieces of food eaten', 45, false],
  FOOD_EATEN_3: ['30 pieces of food eaten', 46, false],
  FOOD_EATEN_4: ['40 pieces of food eaten', 47, false],
  MASTERY_WARRIOR: ['', -1, false],
  MASTERY_MAGE: ['', -1, false],
  MASTERY_ROGUE: ['', -1, false],
  MASTERY_HUNTRESS: ['', -1, false],
  ITEM_LEVEL_1: ['Item of level 3 acquired', 48, false],
  ITEM_LEVEL_2: ['Item of level 6 acquired', 49, false],
  ITEM_LEVEL_3: ['Item of level 9 acquired', 50, false],
  ITEM_LEVEL_4: ['Item of level 12 acquired', 51, false],
  RARE_ALBINO: ['', -1, false],
  RARE_BANDIT: ['', -1, false],
  RARE_SHIELDED: ['', -1, false],
  RARE_SENIOR: ['', -1, false],
  RARE_ACIDIC: ['', -1, false],
  RARE: ['All rare monsters slain', 37, true],
  VICTORY_WARRIOR: ['', -1, false],
  VICTORY_MAGE: ['', -1, false],
  VICTORY_ROGUE: ['', -1, false],
  VICTORY_HUNTRESS: ['', -1, false],
  VICTORY: ['Amulet of Yendor obtained', 22, false],
  VICTORY_ALL_CLASSES: ['Amulet of Yendor obtained by Warrior, Mage, Rogue & Huntress', 36, true],
  MASTERY_COMBO: ['7-hit combo', 56, false],
  POTIONS_COOKED_1: ['3 potions cooked', 52, false],
  POTIONS_COOKED_2: ['6 potions cooked', 53, false],
  POTIONS_COOKED_3: ['9 potions cooked', 54, false],
  POTIONS_COOKED_4: ['12 potions cooked', 55, false],
  NO_MONSTERS_SLAIN: ['Level completed without killing any monsters', 28, false],
  GRIM_WEAPON: ['Monster killed by a Grim weapon', 29, false],
  PIRANHAS: ['6 piranhas killed', 30, false],
  NIGHT_HUNTER: ['15 monsters killed at nighttime', 58, false],
  GAMES_PLAYED_1: ['10 games played', 60, true],
  GAMES_PLAYED_2: ['100 games played', 61, true],
  GAMES_PLAYED_3: ['500 games played', 62, true],
  GAMES_PLAYED_4: ['2000 games played', 63, true],
  HAPPY_END: ['Happy end', 38, false],
  CHAMPION: ['Challenge won', 39, true],
  SUPPORTER: ['Thanks for your support!', 31, true],
} as const satisfies Record<string, readonly [string, number, boolean]>

/** Upstream `Badges.Badge`, as a string union; its fields come from `Badges.description` and friends. */
export type Badge = keyof typeof BADGE_TABLE

export const BADGES = Object.keys(BADGE_TABLE) as Badge[]

function isBadge(name: string): name is Badge {
  return Object.prototype.hasOwnProperty.call(BADGE_TABLE, name)
}

/**
 * PARTIAL PORT — the badge list and its persistence: the run's local badges
 * travel in the game save, the global ones in `badges.dat`. The `validate*`
 * family, which decides when a badge is earned, needs rings, wands, bags and
 * the later bosses, and is not ported yet; `displayBadge` is, but nothing
 * calls it until they are.
 */
export class Badges {
  private constructor() {}

  /** Upstream `Badge.description`, `.image` and `.meta`. */
  public static description(badge: Badge): string {
    return BADGE_TABLE[badge][0]
  }

  public static image(badge: Badge): number {
    return BADGE_TABLE[badge][1]
  }

  public static meta(badge: Badge): boolean {
    return BADGE_TABLE[badge][2]
  }

  private static global: Set<Badge> | null = null
  private static local = new Set<Badge>()

  private static saveNeeded = false

  public static loadingListener: (() => void) | null = null

  public static reset(): void {
    Badges.local.clear()
    Badges.loadGlobal()
  }

  private static readonly BADGES_FILE = 'badges.dat'
  private static readonly BADGES = 'badges'

  private static restore(bundle: Bundle): Set<Badge> {
    const badges = new Set<Badge>()

    // Upstream's loop would NPE on a missing array; an absent key means no badges.
    const names = bundle.getStringArray(Badges.BADGES) ?? []
    for (const name of names) {
      // Upstream drops names it no longer knows (valueOf throws).
      if (isBadge(name)) {
        badges.add(name)
      }
    }

    return badges
  }

  private static store(bundle: Bundle, badges: Set<Badge>): void {
    bundle.put(Badges.BADGES, [...badges])
  }

  public static loadLocal(bundle: Bundle): void {
    Badges.local = Badges.restore(bundle)
  }

  public static saveLocal(bundle: Bundle): void {
    Badges.store(bundle, Badges.local)
  }

  public static loadGlobal(): void {
    if (Badges.global === null) {
      try {
        const bundle = Bundle.read(readFile(Badges.BADGES_FILE))
        Badges.global = bundle !== null ? Badges.restore(bundle) : new Set<Badge>()
      } catch (e) {
        if (!(e instanceof FileNotFoundError)) {
          throw e
        }
        Badges.global = new Set<Badge>()
      }
    }
  }

  public static saveGlobal(): void {
    if (Badges.saveNeeded) {
      const bundle = new Bundle()
      Badges.store(bundle, Badges.globalSet())

      writeFile(Badges.BADGES_FILE, Bundle.write(bundle))
      Badges.saveNeeded = false
    }
  }

  private static globalSet(): Set<Badge> {
    Badges.loadGlobal()
    return Badges.global as Set<Badge>
  }

  /**
   * Counts every finished run, won or lost. Rankings.submit calls it.
   *
   * Rankings comes through `late`: it imports Badges to call this, so a direct
   * import back would be a plain two-way cycle.
   */
  public static validateGamesPlayed(): void {
    const total = late.Rankings.totalNumber

    let badge: Badge | null = null
    if (total >= 10) {
      badge = 'GAMES_PLAYED_1'
    }
    if (total >= 100) {
      badge = 'GAMES_PLAYED_2'
    }
    if (total >= 500) {
      badge = 'GAMES_PLAYED_3'
    }
    if (total >= 2000) {
      badge = 'GAMES_PLAYED_4'
    }

    Badges.displayBadge(badge)
  }

  /** Upstream is private; exported for the validators as they land. */
  public static displayBadge(badge: Badge | null): void {
    if (badge === null) {
      return
    }

    const global = Badges.globalSet()
    if (global.has(badge)) {
      if (!Badges.meta(badge)) {
        GLog.h('Badge endorsed: %s', Badges.description(badge))
      }
    } else {
      global.add(badge)
      Badges.saveNeeded = true

      if (Badges.meta(badge)) {
        GLog.h('New super badge: %s', Badges.description(badge))
      } else {
        GLog.h('New badge: %s', Badges.description(badge))
      }
      // PixelScene comes through `late`: it is the base of every scene, and
      // this module is reached from deep inside the actor graph.
      late.PixelScene.showBadge(badge)
    }
  }

  public static isUnlocked(badge: Badge): boolean {
    return Badges.globalSet().has(badge)
  }

  public static disown(badge: Badge): void {
    Badges.loadGlobal()
    Badges.globalSet().delete(badge)
    Badges.saveNeeded = true
  }

  public static filtered(global: boolean): Badge[] {
    const filtered = new Set<Badge>(global ? Badges.globalSet() : Badges.local)

    for (const badge of [...filtered]) {
      if ((!global && Badges.meta(badge)) || Badges.image(badge) === -1) {
        filtered.delete(badge)
      }
    }

    const leaveBest = (...badges: Badge[]): void => Badges.leaveBest(filtered, ...badges)
    leaveBest('MONSTERS_SLAIN_1', 'MONSTERS_SLAIN_2', 'MONSTERS_SLAIN_3', 'MONSTERS_SLAIN_4')
    leaveBest('GOLD_COLLECTED_1', 'GOLD_COLLECTED_2', 'GOLD_COLLECTED_3', 'GOLD_COLLECTED_4')
    leaveBest('BOSS_SLAIN_1', 'BOSS_SLAIN_2', 'BOSS_SLAIN_3', 'BOSS_SLAIN_4')
    leaveBest('LEVEL_REACHED_1', 'LEVEL_REACHED_2', 'LEVEL_REACHED_3', 'LEVEL_REACHED_4')
    leaveBest('STRENGTH_ATTAINED_1', 'STRENGTH_ATTAINED_2', 'STRENGTH_ATTAINED_3', 'STRENGTH_ATTAINED_4')
    leaveBest('FOOD_EATEN_1', 'FOOD_EATEN_2', 'FOOD_EATEN_3', 'FOOD_EATEN_4')
    leaveBest('ITEM_LEVEL_1', 'ITEM_LEVEL_2', 'ITEM_LEVEL_3', 'ITEM_LEVEL_4')
    leaveBest('POTIONS_COOKED_1', 'POTIONS_COOKED_2', 'POTIONS_COOKED_3', 'POTIONS_COOKED_4')
    leaveBest('BOSS_SLAIN_1_ALL_CLASSES', 'BOSS_SLAIN_3_ALL_SUBCLASSES')
    leaveBest('DEATH_FROM_FIRE', 'YASD')
    leaveBest('DEATH_FROM_GAS', 'YASD')
    leaveBest('DEATH_FROM_HUNGER', 'YASD')
    leaveBest('DEATH_FROM_POISON', 'YASD')
    leaveBest('ALL_POTIONS_IDENTIFIED', 'ALL_ITEMS_IDENTIFIED')
    leaveBest('ALL_SCROLLS_IDENTIFIED', 'ALL_ITEMS_IDENTIFIED')
    leaveBest('ALL_RINGS_IDENTIFIED', 'ALL_ITEMS_IDENTIFIED')
    leaveBest('ALL_WANDS_IDENTIFIED', 'ALL_ITEMS_IDENTIFIED')
    leaveBest('VICTORY', 'VICTORY_ALL_CLASSES')
    leaveBest('VICTORY', 'HAPPY_END')
    leaveBest('VICTORY', 'CHAMPION')
    leaveBest('GAMES_PLAYED_1', 'GAMES_PLAYED_2', 'GAMES_PLAYED_3', 'GAMES_PLAYED_4')

    // Collections.sort on an enum: declaration order.
    return [...filtered].sort((a, b) => BADGES.indexOf(a) - BADGES.indexOf(b))
  }

  private static leaveBest(list: Set<Badge>, ...badges: Badge[]): void {
    for (let i = badges.length - 1; i > 0; i--) {
      if (list.has(badges[i])) {
        for (let j = 0; j < i; j++) {
          list.delete(badges[j])
        }
        break
      }
    }
  }
}

bindLate('Badges', Badges)
