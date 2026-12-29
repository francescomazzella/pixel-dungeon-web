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

import type { LootCategoryDef } from './types'

/**
 * The random item generator's rows, as upstream 1.9.1's Generator has them:
 * each category's chance, the class its members share, and its items,
 * weighted. Held to the code it replaced by `tables.snapshot.test.ts`.
 *
 * The categories themselves (and their order, which sorts the backpack) are
 * Generator's; a mod can change a row, not add one.
 */
export const LOOT: Readonly<Record<string, LootCategoryDef>> = {
  WEAPON: {
    // The short sword, the dart and the boomerang are starting kit only.
    prob: 15,
    superClass: 'items.weapon.Weapon',
    items: [
      [1, 'items.weapon.melee.Dagger'],
      [1, 'items.weapon.melee.Knuckles'],
      [1, 'items.weapon.melee.Quarterstaff'],
      [1, 'items.weapon.melee.Spear'],
      [1, 'items.weapon.melee.Mace'],
      [1, 'items.weapon.melee.Sword'],
      [1, 'items.weapon.melee.Longsword'],
      [1, 'items.weapon.melee.BattleAxe'],
      [1, 'items.weapon.melee.WarHammer'],
      [1, 'items.weapon.melee.Glaive'],
      [0, 'items.weapon.melee.ShortSword'],
      [0, 'items.weapon.missiles.Dart'],
      [1, 'items.weapon.missiles.Javelin'],
      [1, 'items.weapon.missiles.IncendiaryDart'],
      [1, 'items.weapon.missiles.CurareDart'],
      [1, 'items.weapon.missiles.Shuriken'],
      [0, 'items.weapon.missiles.Boomerang'],
      [1, 'items.weapon.missiles.Tamahawk'],
    ],
  },
  ARMOR: {
    prob: 10,
    superClass: 'items.armor.Armor',
    items: [
      [1, 'items.armor.ClothArmor'],
      [1, 'items.armor.LeatherArmor'],
      [1, 'items.armor.MailArmor'],
      [1, 'items.armor.ScaleArmor'],
      [1, 'items.armor.PlateArmor'],
    ],
  },
  POTION: {
    // Strength and might are 0: the level spawns those on a quota.
    prob: 50,
    superClass: 'items.potions.Potion',
    items: [
      [45, 'items.potions.PotionOfHealing'],
      [4, 'items.potions.PotionOfExperience'],
      [15, 'items.potions.PotionOfToxicGas'],
      [10, 'items.potions.PotionOfParalyticGas'],
      [15, 'items.potions.PotionOfLiquidFlame'],
      [10, 'items.potions.PotionOfLevitation'],
      [0, 'items.potions.PotionOfStrength'],
      [20, 'items.potions.PotionOfMindVision'],
      [12, 'items.potions.PotionOfPurity'],
      [10, 'items.potions.PotionOfInvisibility'],
      [0, 'items.potions.PotionOfMight'],
      [10, 'items.potions.PotionOfFrost'],
    ],
  },
  SCROLL: {
    // Upgrade is 0: the level spawns those on a quota.
    prob: 40,
    superClass: 'items.scrolls.Scroll',
    items: [
      [30, 'items.scrolls.ScrollOfIdentify'],
      [10, 'items.scrolls.ScrollOfTeleportation'],
      [15, 'items.scrolls.ScrollOfRemoveCurse'],
      [10, 'items.scrolls.ScrollOfRecharging'],
      [15, 'items.scrolls.ScrollOfMagicMapping'],
      [12, 'items.scrolls.ScrollOfChallenge'],
      [8, 'items.scrolls.ScrollOfTerror'],
      [8, 'items.scrolls.ScrollOfLullaby'],
      [4, 'items.scrolls.ScrollOfPsionicBlast'],
      [6, 'items.scrolls.ScrollOfMirrorImage'],
      [0, 'items.scrolls.ScrollOfUpgrade'],
      [1, 'items.scrolls.ScrollOfEnchantment'],
    ],
  },
  WAND: {
    // Magic missile is 0: it is the mage's own wand.
    prob: 4,
    superClass: 'items.wands.Wand',
    items: [
      [10, 'items.wands.WandOfTeleportation'],
      [10, 'items.wands.WandOfSlowness'],
      [15, 'items.wands.WandOfFirebolt'],
      [6, 'items.wands.WandOfRegrowth'],
      [10, 'items.wands.WandOfPoison'],
      [11, 'items.wands.WandOfBlink'],
      [15, 'items.wands.WandOfLightning'],
      [10, 'items.wands.WandOfAmok'],
      [6, 'items.wands.WandOfReach'],
      [10, 'items.wands.WandOfFlock'],
      [0, 'items.wands.WandOfMagicMissile'],
      [5, 'items.wands.WandOfDisintegration'],
      [5, 'items.wands.WandOfAvalanche'],
    ],
  },
  RING: {
    // Haggler and thorns are 0: the thief drops the one, the other is placed.
    prob: 2,
    superClass: 'items.rings.Ring',
    items: [
      [1, 'items.rings.RingOfMending'],
      [1, 'items.rings.RingOfDetection'],
      [1, 'items.rings.RingOfShadows'],
      [1, 'items.rings.RingOfPower'],
      [1, 'items.rings.RingOfHerbalism'],
      [1, 'items.rings.RingOfAccuracy'],
      [1, 'items.rings.RingOfEvasion'],
      [1, 'items.rings.RingOfSatiety'],
      [1, 'items.rings.RingOfHaste'],
      [1, 'items.rings.RingOfElements'],
      [0, 'items.rings.RingOfHaggler'],
      [0, 'items.rings.RingOfThorns'],
    ],
  },
  SEED: {
    // Rotberry is 0: its seed is a quest item.
    prob: 5,
    superClass: 'plants.Plant$Seed',
    items: [
      [1, 'plants.Firebloom$Seed'],
      [1, 'plants.Icecap$Seed'],
      [1, 'plants.Sorrowmoss$Seed'],
      [1, 'plants.Dreamweed$Seed'],
      [1, 'plants.Sungrass$Seed'],
      [1, 'plants.Earthroot$Seed'],
      [1, 'plants.Fadeleaf$Seed'],
      [0, 'plants.Rotberry$Seed'],
    ],
  },
  FOOD: {
    // Never rolled at random: each level spawns one on a quota.
    prob: 0,
    superClass: 'items.food.Food',
    items: [
      [4, 'items.food.Food'],
      [1, 'items.food.Pasty'],
      [0, 'items.food.MysteryMeat'],
    ],
  },
  GOLD: {
    prob: 50,
    superClass: 'items.Gold',
    items: [[1, 'items.Gold']],
  },
  MISC: {
    prob: 5,
    superClass: 'items.Item',
    items: [
      [2, 'items.Bomb'],
      [1, 'items.Honeypot'],
    ],
  },
}
