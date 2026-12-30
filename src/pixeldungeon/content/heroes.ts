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

import type { HeroClassDef, SubClassDef } from './types'

/**
 * The hero classes and their subclasses, as upstream 1.9.1 has them: their
 * words, looks, starting kits (HeroClass.initWarrior and the rest, in the
 * order upstream collects them), save files, and what sets each apart in
 * play (its traits; see HERO_TRAITS). Held to the classes as ported by
 * `actors/hero/heroes.snapshot.test.ts`. What a subclass does stays in code,
 * keyed by its name.
 *
 * Web addition (PORTING.md, "Content as data").
 */
export const HERO_CLASS_DEFS: Readonly<Record<string, HeroClassDef>> = {
  WARRIOR: {
    title: 'actors.hero.HeroClass.HeroClasses.title.WARRIOR',
    perks: [
      'actors.hero.HeroClass.HeroClasses.WAR_PERKS.0',
      'actors.hero.HeroClass.HeroClasses.WAR_PERKS.1',
      'actors.hero.HeroClass.HeroClasses.WAR_PERKS.2',
      'actors.hero.HeroClass.HeroClasses.WAR_PERKS.3',
      'actors.hero.HeroClass.HeroClasses.WAR_PERKS.4',
    ],
    sprite: 'warrior.png',
    avatar: 0,
    icon: 'WARRIOR',
    saveFile: 'warrior.dat',
    depthFile: 'warrior%d.dat',
    str: 1,
    armor: 'items.armor.ClothArmor',
    weapon: 'items.weapon.melee.ShortSword',
    items: [
      {
        item: 'items.food.Food',
      },
      {
        item: 'items.bags.Keyring',
      },
      {
        item: 'items.weapon.missiles.Dart',
        quantity: 8,
      },
    ],
    quickslot: 'items.weapon.missiles.Dart',
    known: ['items.potions.PotionOfStrength'],
    classArmor: 'items.armor.WarriorArmor',
    subclasses: ['GLADIATOR', 'BERSERKER'],
    mastery: 'MASTERY_WARRIOR',
    traits: ['eatHeals', 'throwsBadly'],
  },
  MAGE: {
    title: 'actors.hero.HeroClass.HeroClasses.title.MAGE',
    perks: [
      'actors.hero.HeroClass.HeroClasses.MAG_PERKS.0',
      'actors.hero.HeroClass.HeroClasses.MAG_PERKS.1',
      'actors.hero.HeroClass.HeroClasses.MAG_PERKS.2',
      'actors.hero.HeroClass.HeroClasses.MAG_PERKS.3',
      'actors.hero.HeroClass.HeroClasses.MAG_PERKS.4',
    ],
    sprite: 'mage.png',
    avatar: 1,
    icon: 'MAGE',
    saveFile: 'mage.dat',
    depthFile: 'mage%d.dat',
    armor: 'items.armor.ClothArmor',
    weapon: 'items.weapon.melee.Knuckles',
    items: [
      {
        item: 'items.food.Food',
      },
      {
        item: 'items.bags.Keyring',
      },
      {
        item: 'items.wands.WandOfMagicMissile',
      },
    ],
    quickslot: 'items.wands.WandOfMagicMissile',
    known: ['items.scrolls.ScrollOfIdentify'],
    classArmor: 'items.armor.MageArmor',
    subclasses: ['BATTLEMAGE', 'WARLOCK'],
    mastery: 'MASTERY_MAGE',
    traits: ['eatRecharges', 'wands'],
  },
  ROGUE: {
    title: 'actors.hero.HeroClass.HeroClasses.title.ROGUE',
    perks: [
      'actors.hero.HeroClass.HeroClasses.ROG_PERKS.0',
      'actors.hero.HeroClass.HeroClasses.ROG_PERKS.1',
      'actors.hero.HeroClass.HeroClasses.ROG_PERKS.2',
      'actors.hero.HeroClass.HeroClasses.ROG_PERKS.3',
      'actors.hero.HeroClass.HeroClasses.ROG_PERKS.4',
      'actors.hero.HeroClass.HeroClasses.ROG_PERKS.5',
    ],
    sprite: 'rogue.png',
    avatar: 2,
    icon: 'ROGUE',
    saveFile: 'game.dat',
    depthFile: 'depth%d.dat',
    armor: 'items.armor.ClothArmor',
    weapon: 'items.weapon.melee.Dagger',
    ring: {
      item: 'items.rings.RingOfShadows',
      upgrade: 1,
    },
    items: [
      {
        item: 'items.food.Food',
      },
      {
        item: 'items.bags.Keyring',
      },
      {
        item: 'items.weapon.missiles.Dart',
        quantity: 8,
      },
    ],
    quickslot: 'items.weapon.missiles.Dart',
    known: ['items.scrolls.ScrollOfMagicMapping'],
    classArmor: 'items.armor.RogueArmor',
    subclasses: ['ASSASSIN', 'FREERUNNER'],
    masteryTab: ['FREERUNNER', 'ASSASSIN'],
    mastery: 'MASTERY_ROGUE',
    traits: ['slowHunger', 'evasive', 'ringTouch', 'throwsWeapons', 'keenEyed'],
  },
  HUNTRESS: {
    title: 'actors.hero.HeroClass.HeroClasses.title.HUNTRESS',
    perks: [
      'actors.hero.HeroClass.HeroClasses.HUN_PERKS.0',
      'actors.hero.HeroClass.HeroClasses.HUN_PERKS.1',
      'actors.hero.HeroClass.HeroClasses.HUN_PERKS.2',
      'actors.hero.HeroClass.HeroClasses.HUN_PERKS.3',
      'actors.hero.HeroClass.HeroClasses.HUN_PERKS.4',
    ],
    sprite: 'ranger.png',
    avatar: 3,
    icon: 'HUNTRESS',
    saveFile: 'ranger.dat',
    depthFile: 'ranger%d.dat',
    hp: -5,
    armor: 'items.armor.ClothArmor',
    weapon: 'items.weapon.melee.Dagger',
    items: [
      {
        item: 'items.food.Food',
      },
      {
        item: 'items.bags.Keyring',
      },
      {
        item: 'items.weapon.missiles.Boomerang',
      },
    ],
    quickslot: 'items.weapon.missiles.Boomerang',
    known: [],
    classArmor: 'items.armor.HuntressArmor',
    subclasses: ['SNIPER', 'WARDEN'],
    mastery: 'MASTERY_HUNTRESS',
    unlockedBy: 'BOSS_SLAIN_3',
    unlockText: 'scenes.StartScene.TXT_UNLOCK',
    traits: ['throwsWeapons', 'marksman', 'dewHeals', 'senses'],
  },
}

export const SUBCLASS_DEFS: Readonly<Record<string, SubClassDef>> = {
  GLADIATOR: {
    title: 'actors.hero.HeroSubClass.HeroSubClasses.title.GLADIATOR',
    desc: 'A successful attack with a melee weapon allows the _Gladiator_ to start a combo, in which every next successful hit inflicts more damage.',
  },
  BERSERKER: {
    title: 'actors.hero.HeroSubClass.HeroSubClasses.title.BERSERKER',
    desc: 'When severely wounded, the _Berserker_ enters a state of wild fury significantly increasing his damage output.',
  },
  WARLOCK: {
    title: 'actors.hero.HeroSubClass.HeroSubClasses.title.WARLOCK',
    desc: 'After killing an enemy the _Warlock_ consumes its soul. It heals his wounds and satisfies his hunger.',
  },
  BATTLEMAGE: {
    title: 'actors.hero.HeroSubClass.HeroSubClasses.title.BATTLEMAGE',
    desc: 'When fighting with a wand in his hands, the _Battlemage_ inflicts additional damage depending on the current number of charges. Every successful hit restores 1 charge to this wand.',
  },
  ASSASSIN: {
    title: 'actors.hero.HeroSubClass.HeroSubClasses.title.ASSASSIN',
    desc: 'actors.hero.HeroSubClass.HeroSubClasses.desc.ASSASSIN',
  },
  FREERUNNER: {
    title: 'actors.hero.HeroSubClass.HeroSubClasses.title.FREERUNNER',
    desc: 'The _Freerunner_ can move almost twice faster, than most of the monsters. When he is running, the Freerunner is much harder to hit. For that he must be unencumbered and not starving.',
  },
  SNIPER: {
    title: 'actors.hero.HeroSubClass.HeroSubClasses.title.SNIPER',
    desc: "_Snipers_ are able to detect weak points in an enemy's armor, effectively ignoring it when using a missile weapon.",
  },
  WARDEN: {
    title: 'actors.hero.HeroSubClass.HeroSubClasses.title.WARDEN',
    desc: 'Having a strong connection with forces of nature gives _Wardens_ an ability to gather dewdrops and seeds from plants. Also trampling a high grass grants them a temporary armor buff.',
  },
}
