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

import type { MobDef } from './types'

/**
 * Every mob's numbers and words, as upstream 1.9.1 has them. Generated from
 * the ported classes, and held to them by `mobs.snapshot.test.ts`; what isn't
 * here (behaviour, numbers that change in play) is still in the class.
 *
 * Keys are the class's upstream name below `actors.mobs`.
 */
export const MOBS: Readonly<Record<string, MobDef>> = {
  Acidic: {
    name: 'acidic scorpio',
    sprite: 'sprites.AcidicSprite',
  },
  Albino: {
    name: 'albino rat',
    sprite: 'sprites.AlbinoSprite',
    hp: 15,
  },
  Bandit: {
    name: 'crazy bandit',
    sprite: 'sprites.BanditSprite',
  },
  Bat: {
    name: 'vampire bat',
    sprite: 'sprites.BatSprite',
    hp: 30,
    defense: 15,
    attack: 16,
    damage: [6, 12],
    armor: 4,
    speed: 2,
    flying: true,
    exp: 7,
    maxLvl: 15,
    resistances: ['items.weapon.enchantments.Leech'],
    description:
      'These brisk and tenacious inhabitants of cave domes may defeat much larger opponents by replenishing their health with each successful attack.',
  },
  Brute: {
    name: 'gnoll brute',
    sprite: 'sprites.BruteSprite',
    hp: 40,
    defense: 15,
    attack: 20,
    armor: 8,
    exp: 8,
    maxLvl: 15,
    loot: { item: 'items.Gold', chance: 0.5 },
    description:
      'Brutes are the largest, strongest and toughest of all gnolls. When severely wounded, they go berserk, inflicting even more damage to their enemies.',
  },
  Crab: {
    name: 'sewer crab',
    sprite: 'sprites.CrabSprite',
    hp: 15,
    defense: 5,
    attack: 12,
    damage: [3, 6],
    armor: 4,
    speed: 2,
    exp: 3,
    maxLvl: 9,
    description:
      'These huge crabs are at the top of the food chain in the sewers. They are extremely fast and their thick exoskeleton can withstand heavy blows.',
  },
  CursePersonification: {
    name: 'curse personification',
    sprite: 'sprites.CursePersonificationSprite',
    damage: [3, 5],
    armor: 1,
    speed: 0.5,
    flying: true,
    exp: 3,
    maxLvl: 5,
    state: 'HUNTING',
    immunities: [
      'actors.buffs.Paralysis',
      'actors.buffs.Roots',
      'actors.buffs.Terror',
      'items.weapon.enchantments.Death',
    ],
    description:
      'This creature resembles the sad ghost, but it swirls with darkness. Its face bears an expression of despair.',
  },
  DM300: {
    boss: true,
    sprite: 'sprites.DM300Sprite',
    hp: 200,
    defense: 18,
    attack: 28,
    damage: [18, 24],
    armor: 10,
    exp: 30,
    resistances: ['items.scrolls.ScrollOfPsionicBlast', 'items.weapon.enchantments.Death'],
    immunities: ['actors.blobs.ToxicGas'],
    description:
      'This machine was created by the Dwarves several centuries ago. Later, Dwarves started to replace machines with golems, elementals and even demons. Eventually it led their civilization to the decline. The DM-300 and similar machines were typically used for construction and mining, and in some cases, for city defense.',
  },
  Elemental: {
    name: 'fire elemental',
    sprite: 'sprites.ElementalSprite',
    hp: 65,
    defense: 20,
    attack: 25,
    damage: [16, 20],
    armor: 5,
    flying: true,
    exp: 10,
    maxLvl: 20,
    immunities: [
      'actors.buffs.Burning',
      'items.scrolls.ScrollOfPsionicBlast',
      'items.wands.WandOfFirebolt',
      'items.weapon.enchantments.Fire',
    ],
    description:
      'Wandering fire elementals are a byproduct of summoning greater entities. They are too chaotic in their nature to be controlled by even the most powerful demonologist.',
  },
  Eye: {
    name: 'evil eye',
    sprite: 'sprites.EyeSprite',
    hp: 100,
    defense: 20,
    attack: 30,
    armor: 10,
    attackDelay: 1.6,
    flying: true,
    exp: 13,
    maxLvl: 25,
    resistances: [
      'items.wands.WandOfDisintegration',
      'items.weapon.enchantments.Death',
      'items.weapon.enchantments.Leech',
    ],
    immunities: ['actors.buffs.Terror'],
    description:
      'One of this demon\'s other names is "orb of hatred", because when it sees an enemy, it uses its deathgaze recklessly, often ignoring its allies and wounding them.',
  },
  FetidRat: {
    name: 'fetid rat',
    sprite: 'sprites.FetidRatSprite',
    hp: 15,
    defense: 5,
    attack: 12,
    damage: [2, 6],
    armor: 2,
    exp: 3,
    maxLvl: 5,
    state: 'WANDERING',
    immunities: ['actors.buffs.Paralysis'],
    description: 'This marsupial rat is much larger than a regular one. It is surrounded by a foul cloud.',
  },
  Gnoll: {
    name: 'gnoll scout',
    sprite: 'sprites.GnollSprite',
    hp: 12,
    defense: 4,
    attack: 11,
    damage: [2, 5],
    armor: 2,
    exp: 2,
    maxLvl: 8,
    loot: { item: 'items.Gold', chance: 0.5 },
    description:
      'Gnolls are hyena-like humanoids. They dwell in sewers and dungeons, venturing up to raid the surface from time to time. Gnoll scouts are regular members of their pack, they are not as strong as brutes and not as intelligent as shamans.',
  },
  Golem: {
    name: 'golem',
    sprite: 'sprites.GolemSprite',
    hp: 85,
    defense: 18,
    attack: 28,
    damage: [20, 40],
    armor: 12,
    attackDelay: 1.5,
    exp: 12,
    maxLvl: 22,
    resistances: ['items.scrolls.ScrollOfPsionicBlast'],
    immunities: ['actors.buffs.Amok', 'actors.buffs.Sleep', 'actors.buffs.Terror'],
    description:
      'The Dwarves tried to combine their knowledge of mechanisms with their newfound power of elemental binding. They used spirits of earth as the "soul" for the mechanical bodies of golems, which were believed to be most controllable of all. Despite this, the tiniest mistake in the ritual could cause an outbreak.',
  },
  Goo: {
    boss: true,
    sprite: 'sprites.GooSprite',
    hp: 80,
    defense: 12,
    armor: 2,
    exp: 10,
    resistances: [
      'actors.blobs.ToxicGas',
      'items.scrolls.ScrollOfPsionicBlast',
      'items.weapon.enchantments.Death',
    ],
    description:
      "Little known about The Goo. It's quite possible that it is not even a creature, but rather a conglomerate of substances from the sewers that gained rudiments of free will.",
  },
  King: {
    boss: true,
    sprite: 'sprites.KingSprite',
    hp: 300,
    defense: 25,
    attack: 32,
    damage: [20, 38],
    armor: 14,
    exp: 40,
    resistances: [
      'actors.blobs.ToxicGas',
      'items.scrolls.ScrollOfPsionicBlast',
      'items.wands.WandOfDisintegration',
      'items.weapon.enchantments.Death',
    ],
    immunities: ['actors.buffs.Paralysis', 'actors.buffs.Vertigo'],
    description:
      'The last king of dwarves was known for his deep understanding of processes of life and death. He has persuaded members of his court to participate in a ritual, that should have granted them eternal youthfulness. In the end he was the only one, who got it - and an army of undead as a bonus.',
  },
  'King.Undead': {
    name: 'undead dwarf',
    sprite: 'sprites.UndeadSprite',
    hp: 28,
    defense: 15,
    attack: 16,
    damage: [12, 16],
    armor: 5,
    exp: 0,
    state: 'WANDERING',
    immunities: ['actors.buffs.Paralysis', 'items.weapon.enchantments.Death'],
    description:
      'These undead dwarves, risen by the will of the King of Dwarves, were members of his court. They appear as skeletons with a stunning amount of facial hair.',
  },
  Mimic: {
    name: 'mimic',
    sprite: 'sprites.MimicSprite',
    immunities: ['items.scrolls.ScrollOfPsionicBlast'],
    description:
      'Mimics are magical creatures which can take any shape they wish. In dungeons they almost always choose a shape of a treasure chest, because they know how to beckon an adventurer.',
  },
  Monk: {
    name: 'dwarf monk',
    sprite: 'sprites.MonkSprite',
    hp: 70,
    defense: 30,
    attack: 30,
    damage: [12, 16],
    armor: 2,
    attackDelay: 0.5,
    exp: 11,
    maxLvl: 21,
    immunities: ['actors.buffs.Amok', 'actors.buffs.Terror'],
    description:
      "These monks are fanatics, who devoted themselves to protecting their city's secrets from all aliens. They don't use any armor or weapons, relying solely on the art of hand-to-hand combat.",
  },
  Piranha: {
    name: 'giant piranha',
    sprite: 'sprites.PiranhaSprite',
    speed: 2,
    exp: 0,
    description:
      'These carnivorous fish are not natural inhabitants of underground pools. They were bred specifically to protect flooded treasure vaults.',
  },
  Rat: {
    name: 'marsupial rat',
    sprite: 'sprites.RatSprite',
    hp: 8,
    defense: 3,
    attack: 8,
    damage: [1, 5],
    armor: 1,
    maxLvl: 5,
    description:
      'Marsupial rats are aggressive, but rather weak denizens of the sewers. They can be dangerous only in big numbers.',
  },
  Scorpio: {
    name: 'scorpio',
    sprite: 'sprites.ScorpioSprite',
    hp: 95,
    defense: 24,
    attack: 36,
    damage: [20, 32],
    armor: 16,
    exp: 14,
    maxLvl: 25,
    resistances: ['actors.buffs.Poison', 'items.weapon.enchantments.Leech'],
    description:
      'These huge arachnid-like demonic creatures avoid close combat by all means, firing crippling serrated spikes from long distances.',
  },
  Senior: {
    name: 'senior monk',
    sprite: 'sprites.SeniorSprite',
    damage: [12, 20],
  },
  Shaman: {
    name: 'gnoll shaman',
    sprite: 'sprites.ShamanSprite',
    hp: 18,
    defense: 8,
    attack: 11,
    damage: [2, 6],
    armor: 4,
    exp: 6,
    maxLvl: 14,
    loot: { category: 'SCROLL', chance: 0.33 },
    description:
      'The most intelligent gnolls can master shamanistic magic. Gnoll shamans prefer battle spells to compensate for lack of might, not hesitating to use them on those who question their status in a tribe.',
  },
  Shielded: {
    name: 'shielded brute',
    sprite: 'sprites.ShieldedSprite',
    defense: 20,
    armor: 10,
  },
  Skeleton: {
    name: 'skeleton',
    sprite: 'sprites.SkeletonSprite',
    hp: 25,
    defense: 9,
    attack: 12,
    damage: [3, 8],
    armor: 5,
    exp: 5,
    maxLvl: 10,
    immunities: ['items.weapon.enchantments.Death'],
    description:
      'Skeletons are composed of corpses bones from unlucky adventurers and inhabitants of the dungeon, animated by emanations of evil magic from the depths below. After they have been damaged enough, they disintegrate in an explosion of bones.',
  },
  Spinner: {
    name: 'cave spinner',
    sprite: 'sprites.SpinnerSprite',
    hp: 50,
    defense: 14,
    attack: 20,
    damage: [12, 16],
    armor: 6,
    exp: 9,
    maxLvl: 16,
    resistances: ['actors.buffs.Poison'],
    description:
      "These greenish furry cave spiders try to avoid direct combat, preferring to wait in the distance while their victim, entangled in the spinner's excreted cobweb, slowly dies from their poisonous bite.",
  },
  Statue: {
    name: 'animated statue',
    sprite: 'sprites.StatueSprite',
    exp: 0,
    state: 'PASSIVE',
    resistances: [
      'actors.blobs.ToxicGas',
      'actors.buffs.Poison',
      'items.scrolls.ScrollOfPsionicBlast',
      'items.weapon.enchantments.Death',
    ],
    immunities: ['items.weapon.enchantments.Leech'],
  },
  Succubus: {
    name: 'succubus',
    sprite: 'sprites.SuccubusSprite',
    hp: 80,
    defense: 25,
    attack: 40,
    damage: [15, 25],
    armor: 10,
    exp: 12,
    maxLvl: 25,
    resistances: [],
    immunities: ['actors.buffs.Sleep'],
    description:
      'The succubi are demons that look like seductive (in a slightly gothic way) girls. Using its magic, the succubus can charm a hero, who will become unable to attack anything until the charm wears off.',
  },
  Swarm: {
    name: 'swarm of flies',
    sprite: 'sprites.SwarmSprite',
    hp: 80,
    defense: 5,
    attack: 12,
    damage: [1, 4],
    flying: true,
    maxLvl: 10,
    description:
      'The deadly swarm of flies buzzes angrily. Every non-magical attack will split it into two smaller but equally dangerous swarms.',
  },
  Tengu: {
    boss: true,
    sprite: 'sprites.TenguSprite',
    hp: 120,
    defense: 20,
    attack: 20,
    damage: [8, 15],
    armor: 5,
    exp: 20,
    description:
      'Tengu are members of the ancient assassins clan, which is also called Tengu. These assassins are noted for extensive use of shuriken and traps.',
  },
  Thief: {
    name: 'crazy thief',
    sprite: 'sprites.ThiefSprite',
    hp: 20,
    defense: 12,
    attack: 12,
    damage: [1, 7],
    armor: 3,
    attackDelay: 0.5,
    exp: 5,
    maxLvl: 10,
    loot: { item: 'items.rings.RingOfHaggler', chance: 0.01 },
  },
  Warlock: {
    name: 'dwarf warlock',
    sprite: 'sprites.WarlockSprite',
    hp: 70,
    defense: 18,
    attack: 25,
    damage: [12, 20],
    armor: 8,
    exp: 11,
    maxLvl: 21,
    loot: { category: 'POTION', chance: 0.83 },
    resistances: [],
    description:
      "When dwarves' interests have shifted from engineering to arcane arts, warlocks have come to power in the city. They started with elemental magic, but soon switched to demonology and necromancy.",
  },
  Wraith: {
    name: 'wraith',
    sprite: 'sprites.WraithSprite',
    hp: 1,
    flying: true,
    exp: 0,
    immunities: ['actors.buffs.Terror', 'items.weapon.enchantments.Death'],
    description:
      'A wraith is a vengeful spirit of a sinner, whose grave or tomb was disturbed. Being an ethereal entity, it is very hard to hit with a regular weapon.',
  },
  Yog: {
    boss: true,
    sprite: 'sprites.YogSprite',
    hp: 300,
    exp: 50,
    state: 'PASSIVE',
    immunities: [
      'actors.blobs.ToxicGas',
      'actors.buffs.Amok',
      'actors.buffs.Burning',
      'actors.buffs.Charm',
      'actors.buffs.Sleep',
      'actors.buffs.Terror',
      'items.scrolls.ScrollOfPsionicBlast',
      'items.weapon.enchantments.Death',
    ],
  },
  'Yog.BurningFist': {
    boss: true,
    name: 'burning fist',
    sprite: 'sprites.BurningFistSprite',
    hp: 200,
    defense: 25,
    attack: 36,
    damage: [20, 32],
    armor: 15,
    exp: 0,
    state: 'WANDERING',
    resistances: [
      'actors.blobs.ToxicGas',
      'items.scrolls.ScrollOfPsionicBlast',
      'items.weapon.enchantments.Death',
    ],
    immunities: ['actors.buffs.Amok', 'actors.buffs.Burning', 'actors.buffs.Sleep', 'actors.buffs.Terror'],
  },
  'Yog.Larva': {
    sprite: 'sprites.LarvaSprite',
    hp: 25,
    defense: 20,
    attack: 30,
    damage: [15, 20],
    armor: 8,
    exp: 0,
    state: 'HUNTING',
  },
  'Yog.RottingFist': {
    boss: true,
    name: 'rotting fist',
    sprite: 'sprites.RottingFistSprite',
    hp: 300,
    defense: 25,
    attack: 36,
    damage: [24, 36],
    armor: 15,
    exp: 0,
    state: 'WANDERING',
    resistances: [
      'actors.blobs.ToxicGas',
      'items.scrolls.ScrollOfPsionicBlast',
      'items.weapon.enchantments.Death',
    ],
    immunities: [
      'actors.buffs.Amok',
      'actors.buffs.Poison',
      'actors.buffs.Sleep',
      'actors.buffs.Terror',
      'actors.buffs.Vertigo',
    ],
  },
  'npcs.Bee': {
    name: 'golden bee',
    sprite: 'sprites.BeeSprite',
    flying: true,
    immunities: ['actors.buffs.Poison'],
    description:
      "Despite their small size, golden bees tend to protect their master fiercely. They don't live long though.",
  },
  'npcs.Blacksmith': {
    name: 'troll blacksmith',
    sprite: 'sprites.BlacksmithSprite',
    description:
      'This troll blacksmith looks like all trolls look: he is tall and lean, and his skin resembles stone in both color and texture. The troll blacksmith is tinkering with unproportionally small tools.',
  },
  'npcs.Ghost': {
    name: 'sad ghost',
    sprite: 'sprites.GhostSprite',
    flying: true,
    state: 'WANDERING',
    immunities: ['actors.buffs.Paralysis', 'actors.buffs.Roots'],
    description:
      'The ghost is barely visible. It looks like a shapeless spot of faint light with a sorrowful face.',
  },
  'npcs.Imp': {
    name: 'ambitious imp',
    sprite: 'sprites.ImpSprite',
    description:
      'Imps are lesser demons. They are notable for neither their strength nor their magic talent, but they are quite smart and sociable. Many imps prefer to live among non-demons.',
  },
  'npcs.ImpShopkeeper': {
    name: 'ambitious imp',
    sprite: 'sprites.ImpSprite',
    description:
      'Imps are lesser demons. They are notable for neither their strength nor their magic talent. But they are quite smart and sociable, and many of imps prefer to live and do business among non-demons.',
  },
  'npcs.MirrorImage': {
    name: 'mirror image',
    sprite: 'sprites.MirrorSprite',
    state: 'HUNTING',
    immunities: ['actors.blobs.ToxicGas', 'actors.buffs.Burning'],
    description: "This illusion bears a close resemblance to you, but it's paler and twitches a little.",
  },
  'npcs.RatKing': {
    name: 'rat king',
    sprite: 'sprites.RatKingSprite',
    state: 'SLEEPING',
    description:
      "This rat is a little bigger than a regular marsupial rat and it's wearing a tiny crown on its head.",
  },
  'npcs.Shopkeeper': {
    name: 'shopkeeper',
    sprite: 'sprites.ShopkeeperSprite',
    description:
      'This stout guy looks more appropriate for a trade district in some large city than for a dungeon. His prices explain why he prefers to do business here.',
  },
  'npcs.Wandmaker': {
    name: 'old wandmaker',
    sprite: 'sprites.WandmakerSprite',
    description:
      'This old but hale gentleman wears a slightly confused expression. He is protected by a magic shield.',
  },
}
