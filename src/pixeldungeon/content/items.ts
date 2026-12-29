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

import type { ItemDef } from './types'

/**
 * Every item's numbers and text, as upstream 1.9.1's classes set them: name,
 * picture, description, price, flags, and the stats weapons and armor are
 * built from. A subclass's entry is laid over its parent's. Held to the code
 * it replaced by `items.snapshot.test.ts`.
 */
export const ITEMS: Readonly<Record<string, ItemDef>> = {
  'items.Amulet': {
    name: 'Amulet of Yendor',
    image: 'AMULET',
    unique: true,
  },
  'items.Ankh': {
    name: 'Ankh',
    image: 'ANKH',
    stackable: true,
  },
  'items.ArmorKit': {
    name: 'armor kit',
    image: 'KIT',
    unique: true,
  },
  'items.Bomb': {
    name: 'bomb',
    image: 'BOMB',
    stackable: true,
    price: 10,
    priceEach: true,
  },
  'items.DewVial': {
    name: 'dew vial',
    image: 'VIAL',
    unique: true,
  },
  'items.Dewdrop': {
    name: 'dewdrop',
    image: 'DEWDROP',
    stackable: true,
  },
  'items.Gold': {
    name: 'gold',
    image: 'GOLD',
    stackable: true,
  },
  'items.Honeypot': {
    name: 'honeypot',
    image: 'HONEYPOT',
    stackable: true,
    price: 50,
    priceEach: true,
  },
  'items.LloydsBeacon': {
    image: 'BEACON',
    unique: true,
  },
  'items.TomeOfMastery': {
    image: 'MASTERY',
    stackable: false,
    unique: true,
  },
  'items.Torch': {
    name: 'torch',
    image: 'TORCH',
    stackable: true,
  },
  'items.Weightstone': {
    name: 'weightstone',
    image: 'WEIGHT',
    stackable: true,
    price: 40,
    priceEach: true,
  },
  'items.armor.ClothArmor': {
    name: 'cloth armor',
    image: 'ARMOR_CLOTH',
    desc: 'This lightweight armor offers basic protection.',
    tier: 1,
  },
  'items.armor.HuntressArmor': {
    name: 'huntress cloak',
    image: 'ARMOR_HUNTRESS',
    desc: "A huntress in such cloak can create a fan of spectral blades. Each of these blades will target a single enemy in the huntress's field of view, inflicting damage depending on her currently equipped melee weapon.",
  },
  'items.armor.LeatherArmor': {
    name: 'leather armor',
    image: 'ARMOR_LEATHER',
    desc: 'Armor made from tanned monster hide. Not as light as cloth armor but provides better protection.',
    tier: 2,
  },
  'items.armor.MageArmor': {
    name: 'mage robe',
    image: 'ARMOR_MAGE',
    desc: 'Wearing this gorgeous robe, a mage can cast a spell of molten earth: all the enemies in his field of view will be set on fire and unable to move at the same time.',
  },
  'items.armor.MailArmor': {
    name: 'mail armor',
    image: 'ARMOR_MAIL',
    desc: 'Interlocking metal links make for a tough but flexible suit of armor.',
    tier: 3,
  },
  'items.armor.PlateArmor': {
    name: 'plate armor',
    image: 'ARMOR_PLATE',
    desc: 'Enormous plates of metal are joined together into a suit that provides unmatched protection to any adventurer strong enough to bear its staggering weight.',
    tier: 5,
  },
  'items.armor.RogueArmor': {
    name: 'rogue garb',
    image: 'ARMOR_ROGUE',
    desc: 'Wearing this dark garb, a rogue can perform a trick, that is called "smoke bomb" (though no real explosives are used): he blinds enemies who could see him and jumps aside.',
  },
  'items.armor.ScaleArmor': {
    name: 'scale armor',
    image: 'ARMOR_SCALE',
    desc: 'The metal scales sewn onto a leather vest create a flexible, yet protective armor.',
    tier: 4,
  },
  'items.armor.WarriorArmor': {
    name: 'warrior suit of armor',
    image: 'ARMOR_WARRIOR',
    desc: 'While this armor looks heavy, it allows a warrior to perform heroic leap towards a targeted location, slamming down to stun all neighbouring enemies.',
  },
  'items.bags.Keyring': {
    name: 'key ring',
    image: 'KEYRING',
    price: 50,
  },
  'items.bags.ScrollHolder': {
    name: 'scroll holder',
    image: 'HOLDER',
    price: 50,
  },
  'items.bags.SeedPouch': {
    name: 'seed pouch',
    image: 'POUCH',
    price: 50,
  },
  'items.bags.WandHolster': {
    name: 'wand holster',
    image: 'HOLSTER',
    price: 50,
  },
  'items.food.ChargrilledMeat': {
    name: 'chargrilled meat',
    image: 'STEAK',
    price: 5,
    priceEach: true,
  },
  'items.food.Food': {
    name: 'ration of food',
    image: 'RATION',
    stackable: true,
    price: 10,
    priceEach: true,
  },
  'items.food.FrozenCarpaccio': {
    name: 'frozen carpaccio',
    image: 'CARPACCIO',
    price: 10,
    priceEach: true,
  },
  'items.food.MysteryMeat': {
    name: 'mystery meat',
    image: 'MEAT',
    price: 5,
    priceEach: true,
  },
  'items.food.OverpricedRation': {
    name: 'overpriced food ration',
    image: 'OVERPRICED',
    price: 20,
    priceEach: true,
  },
  'items.food.Pasty': {
    name: 'pasty',
    image: 'PASTY',
    price: 20,
    priceEach: true,
  },
  'items.keys.GoldenKey': {
    name: 'golden key',
    image: 'GOLDEN_KEY',
  },
  'items.keys.IronKey': {
    name: 'iron key',
    image: 'IRON_KEY',
  },
  'items.keys.Key': {
    stackable: false,
  },
  'items.keys.SkeletonKey': {
    name: 'skeleton key',
    image: 'SKELETON_KEY',
  },
  'items.potions.Potion': {
    stackable: true,
    price: 20,
    priceEach: true,
  },
  'items.potions.PotionOfExperience': {
    name: 'Potion of Experience',
    desc: 'The storied experiences of multitudes of battles reduced to liquid form, this draught will instantly raise your experience level.',
  },
  'items.potions.PotionOfFrost': {
    name: 'Potion of Frost',
    desc: 'Upon exposure to open air, this chemical will evaporate into a freezing cloud, causing any creature that contacts it to be frozen in place, unable to act and move.',
  },
  'items.potions.PotionOfHealing': {
    name: 'Potion of Healing',
    desc: 'An elixir that will instantly return you to full health and cure poison.',
  },
  'items.potions.PotionOfInvisibility': {
    name: 'Potion of Invisibility',
    desc: "Drinking this potion will render you temporarily invisible. While invisible, enemies will be unable to see you. Attacking an enemy, as well as using a wand or a scroll before enemy's eyes, will dispel the effect.",
  },
  'items.potions.PotionOfLevitation': {
    name: 'Potion of Levitation',
    desc: 'Drinking this curious liquid will cause you to hover in the air, able to drift effortlessly over traps. Flames and gases fill the air, however, and cannot be bypassed while airborne.',
  },
  'items.potions.PotionOfLiquidFlame': {
    name: 'Potion of Liquid Flame',
    desc: 'This flask contains an unstable compound which will burst violently into flame upon exposure to open air.',
  },
  'items.potions.PotionOfMight': {
    name: 'Potion of Might',
    desc: 'This powerful liquid will course through your muscles, permanently increasing your strength by one point and health by five points.',
  },
  'items.potions.PotionOfMindVision': {
    name: 'Potion of Mind Vision',
    desc: 'After drinking this, your mind will become attuned to the psychic signature of distant creatures, enabling you to sense biological presences through walls. Also this potion will permit you to see through nearby walls and doors.',
  },
  'items.potions.PotionOfParalyticGas': {
    name: 'Potion of Paralytic Gas',
    desc: 'Upon exposure to open air, the liquid in this flask will vaporize into a numbing yellow haze. Anyone who inhales the cloud will be paralyzed instantly, unable to move for some time after the cloud dissipates. This item can be thrown at distant enemies to catch them within the effect of the gas.',
  },
  'items.potions.PotionOfPurity': {
    name: 'Potion of Purification',
    desc: 'This reagent will quickly neutralize all harmful gases in the area of effect. Drinking it will give you a temporary immunity to such gases.',
  },
  'items.potions.PotionOfStrength': {
    name: 'Potion of Strength',
    desc: 'This powerful liquid will course through your muscles, permanently increasing your strength by one point.',
  },
  'items.potions.PotionOfToxicGas': {
    name: 'Potion of Toxic Gas',
    desc: 'Uncorking or shattering this pressurized glass will cause its contents to explode into a deadly cloud of toxic green gas. You might choose to fling this potion at distant enemies instead of uncorking it by hand.',
  },
  'items.quest.CorpseDust': {
    name: 'corpse dust',
    image: 'DUST',
    unique: true,
  },
  'items.quest.DarkGold': {
    name: 'dark gold ore',
    image: 'ORE',
    stackable: true,
    unique: true,
  },
  'items.quest.DriedRose': {
    name: 'dried rose',
    image: 'ROSE',
    unique: true,
  },
  'items.quest.DwarfToken': {
    name: 'dwarf token',
    image: 'TOKEN',
    stackable: true,
    unique: true,
    price: 100,
    priceEach: true,
  },
  'items.quest.PhantomFish': {
    name: 'phantom fish',
    image: 'PHANTOM',
    unique: true,
  },
  'items.quest.Pickaxe': {
    name: 'pickaxe',
    image: 'PICKAXE',
    unique: true,
    strength: 14,
  },
  'items.quest.RatSkull': {
    name: 'giant rat skull',
    image: 'SKULL',
    unique: true,
    price: 100,
  },
  'items.rings.RingOfAccuracy': {
    name: 'Ring of Accuracy',
  },
  'items.rings.RingOfDetection': {
    name: 'Ring of Detection',
  },
  'items.rings.RingOfElements': {
    name: 'Ring of Elements',
  },
  'items.rings.RingOfEvasion': {
    name: 'Ring of Evasion',
  },
  'items.rings.RingOfHaggler': {
    name: 'Ring of Haggler',
  },
  'items.rings.RingOfHaste': {
    name: 'Ring of Haste',
  },
  'items.rings.RingOfHerbalism': {
    name: 'Ring of Herbalism',
  },
  'items.rings.RingOfMending': {
    name: 'Ring of Mending',
  },
  'items.rings.RingOfPower': {
    name: 'Ring of Power',
  },
  'items.rings.RingOfSatiety': {
    name: 'Ring of Satiety',
  },
  'items.rings.RingOfShadows': {
    name: 'Ring of Shadows',
  },
  'items.rings.RingOfThorns': {
    name: 'Ring of Thorns',
  },
  'items.scrolls.Scroll': {
    stackable: true,
    price: 15,
    priceEach: true,
  },
  'items.scrolls.ScrollOfChallenge': {
    name: 'Scroll of Challenge',
    desc: "When read aloud, this scroll will unleash a challenging roar that will awaken all monsters and alert them to the reader's location.",
  },
  'items.scrolls.ScrollOfEnchantment': {
    name: 'Scroll of Enchantment',
    desc: 'This scroll is able to imbue a weapon or an armor with a random enchantment, granting it a special power.',
  },
  'items.scrolls.ScrollOfIdentify': {
    name: 'Scroll of Identify',
    desc: 'Permanently reveals all of the secrets of a single item.',
  },
  'items.scrolls.ScrollOfLullaby': {
    name: 'Scroll of Lullaby',
    desc: 'A soothing melody will put all creatures in your field of view into a deep sleep, giving you a chance to flee or make a surprise attack on them.',
  },
  'items.scrolls.ScrollOfMagicMapping': {
    name: 'Scroll of Magic Mapping',
    desc: 'When this scroll is read, an image of crystal clarity will be etched into your memory, alerting you to the precise layout of the level and revealing all hidden secrets. The locations of items and creatures will remain unknown.',
  },
  'items.scrolls.ScrollOfMirrorImage': {
    name: 'Scroll of Mirror Image',
    desc: 'The incantation on this scroll will create illusionary twins of the reader, which will chase his enemies.',
  },
  'items.scrolls.ScrollOfPsionicBlast': {
    name: 'Scroll of Psionic Blast',
    desc: 'This scroll contains destructive energy, that can be psionically channeled to inflict a massive damage to all creatures within a field of view. An accompanying flash of light will temporarily blind everybody in the area of effect including the reader of the scroll.',
  },
  'items.scrolls.ScrollOfRecharging': {
    name: 'Scroll of Recharging',
    desc: "The raw magical power bound up in this parchment will, when released, recharge all of the reader's wands to full power.",
  },
  'items.scrolls.ScrollOfRemoveCurse': {
    name: 'Scroll of Remove Curse',
    desc: "The incantation on this scroll will instantly strip from the reader's weapon, armor, rings and carried items any evil enchantments that might prevent the wearer from removing them.",
  },
  'items.scrolls.ScrollOfTeleportation': {
    name: 'Scroll of Teleportation',
    desc: 'The spell on this parchment instantly transports the reader to a random location on the dungeon level. It can be used to escape a dangerous situation, but the unlucky reader might find himself in an even more dangerous place.',
  },
  'items.scrolls.ScrollOfTerror': {
    name: 'Scroll of Terror',
    desc: 'A flash of red light will overwhelm all creatures in your field of view with terror, and they will turn and flee. Attacking a fleeing enemy will dispel the effect.',
  },
  'items.scrolls.ScrollOfUpgrade': {
    name: 'Scroll of Upgrade',
    desc: 'This scroll will upgrade a single item, improving its quality. A wand will increase in power and in number of charges; a weapon will inflict more damage or find its mark more frequently; a suit of armor will deflect additional blows; the effect of a ring on its wearer will intensify. Weapons and armor will also require less strength to use, and any curses on the item will be lifted.',
  },
  'items.scrolls.ScrollOfWipeOut': {
    name: 'Scroll of Wipe Out',
    image: 'SCROLL_WIPE_OUT',
    desc: 'Read this scroll to unleash the wrath of the dungeon spirits, killing everything on the current level. Well, almost everything. Some of the more powerful creatures may be not affected.',
    stackable: true,
    price: 100,
    priceEach: true,
  },
  'items.wands.WandOfAmok': {
    name: 'Wand of Amok',
    desc: 'The purple light from this wand will make the target run amok attacking random creatures in its vicinity.',
  },
  'items.wands.WandOfAvalanche': {
    name: 'Wand of Avalanche',
    desc: 'When a discharge of this wand hits a wall (or any other solid obstacle) it causes an avalanche of stones, damaging and stunning all creatures in the affected area.',
  },
  'items.wands.WandOfBlink': {
    name: 'Wand of Blink',
    desc: 'This wand will allow you to teleport in the chosen direction. Creatures and inanimate obstructions will block the teleportation.',
  },
  'items.wands.WandOfDisintegration': {
    name: 'Wand of Disintegration',
    desc: 'This wand emits a beam of destructive energy, which pierces all creatures in its way. The more targets it hits, the more damage it inflicts to each of them.',
  },
  'items.wands.WandOfFirebolt': {
    name: 'Wand of Firebolt',
    desc: 'This wand unleashes bursts of magical fire. It will ignite flammable terrain, and will damage and burn a creature it hits.',
  },
  'items.wands.WandOfFlock': {
    name: 'Wand of Flock',
    desc: 'A flick of this wand summons a flock of magic sheep, creating temporary impenetrable obstacle.',
  },
  'items.wands.WandOfLightning': {
    name: 'Wand of Lightning',
    desc: 'This wand conjures forth deadly arcs of electricity, which deal damage to several creatures standing close to each other.',
  },
  'items.wands.WandOfMagicMissile': {
    name: 'Wand of Magic Missile',
    image: 'WAND_MAGIC_MISSILE',
    desc: 'This wand launches missiles of pure magical energy, dealing moderate damage to a target creature.',
  },
  'items.wands.WandOfPoison': {
    name: 'Wand of Poison',
    desc: 'The vile blast of this twisted bit of wood will imbue its target with a deadly venom. A creature that is poisoned will suffer periodic damage until the effect ends. The duration of the effect increases with the level of the staff.',
  },
  'items.wands.WandOfReach': {
    name: 'Wand of Reach',
    desc: 'This utility wand can be used to grab objects from a distance and to switch places with enemies. Waves of magic force radiated from it will affect all cells on their way triggering traps, trampling high vegetation, opening closed doors and closing open ones.',
  },
  'items.wands.WandOfRegrowth': {
    name: 'Wand of Regrowth',
    desc: '"When life ceases new life always begins to grow... The eternal cycle always remains!"',
  },
  'items.wands.WandOfSlowness': {
    name: 'Wand of Slowness',
    desc: 'This wand will cause a creature to move and attack at half its ordinary speed until the effect ends',
  },
  'items.wands.WandOfTeleportation': {
    name: 'Wand of Teleportation',
    desc: 'A blast from this wand will teleport a creature against its will to a random place on the current level.',
  },
  'items.weapon.melee.BattleAxe': {
    name: 'battle axe',
    image: 'BATTLE_AXE',
    desc: 'The enormous steel head of this battle axe puts considerable heft behind each stroke.',
    tier: 4,
    accuracy: 1.2,
    delay: 1,
  },
  'items.weapon.melee.Dagger': {
    name: 'dagger',
    image: 'DAGGER',
    desc: 'A simple iron dagger with a well worn wooden handle.',
    tier: 1,
    accuracy: 1.2,
    delay: 1,
  },
  'items.weapon.melee.Glaive': {
    name: 'glaive',
    image: 'GLAIVE',
    desc: 'A polearm consisting of a sword blade on the end of a pole.',
    tier: 5,
    accuracy: 1,
    delay: 1,
  },
  'items.weapon.melee.Knuckles': {
    name: 'knuckleduster',
    image: 'KNUCKLEDUSTER',
    desc: 'A piece of iron shaped to fit around the knuckles.',
    tier: 1,
    accuracy: 1,
    delay: 0.5,
  },
  'items.weapon.melee.Longsword': {
    name: 'longsword',
    image: 'LONG_SWORD',
    desc: 'This towering blade inflicts heavy damage by investing its heft into every cut.',
    tier: 4,
    accuracy: 1,
    delay: 1,
  },
  'items.weapon.melee.Mace': {
    name: 'mace',
    image: 'MACE',
    desc: 'The iron head of this weapon inflicts substantial damage.',
    tier: 3,
    accuracy: 1,
    delay: 0.8,
  },
  'items.weapon.melee.Quarterstaff': {
    name: 'quarterstaff',
    image: 'QUARTERSTAFF',
    desc: 'A staff of hardwood, its ends are shod with iron.',
    tier: 2,
    accuracy: 1,
    delay: 1,
  },
  'items.weapon.melee.ShortSword': {
    name: 'short sword',
    image: 'SHORT_SWORD',
    desc: 'It is indeed quite short, just a few inches longer, than a dagger.',
    tier: 1,
    accuracy: 1,
    delay: 1,
    strength: 11,
  },
  'items.weapon.melee.Spear': {
    name: 'spear',
    image: 'SPEAR',
    desc: 'A slender wooden rod tipped with sharpened iron.',
    tier: 2,
    accuracy: 1,
    delay: 1.5,
  },
  'items.weapon.melee.Sword': {
    name: 'sword',
    image: 'SWORD',
    desc: 'The razor-sharp length of steel blade shines reassuringly.',
    tier: 3,
    accuracy: 1,
    delay: 1,
  },
  'items.weapon.melee.WarHammer': {
    name: 'war hammer',
    image: 'WAR_HAMMER',
    desc: 'Few creatures can withstand the crushing blow of this towering mass of lead and steel.',
    tier: 5,
    accuracy: 1.2,
    delay: 1,
  },
  'items.weapon.missiles.Boomerang': {
    name: 'boomerang',
    image: 'BOOMERANG',
    desc: 'Thrown to the enemy this flat curved wooden missile will return to the hands of its thrower.',
    stackable: false,
    strength: 10,
  },
  'items.weapon.missiles.CurareDart': {
    name: 'curare dart',
    image: 'CURARE_DART',
    desc: "These little evil darts don't do much damage but they can paralyze the target leaving it helpless and motionless for some time.",
    price: 12,
    priceEach: true,
    strength: 14,
    damage: [1, 3],
  },
  'items.weapon.missiles.Dart': {
    name: 'dart',
    image: 'DART',
    desc: 'These simple metal spikes are weighted to fly true and sting their prey with a flick of the wrist.',
    price: 2,
    priceEach: true,
    damage: [1, 4],
  },
  'items.weapon.missiles.IncendiaryDart': {
    name: 'incendiary dart',
    image: 'INCENDIARY_DART',
    desc: 'The spike on each of these darts is designed to pin it to its target while the unstable compounds strapped to its length burst into brilliant flames.',
    price: 10,
    priceEach: true,
    strength: 12,
    damage: [1, 2],
  },
  'items.weapon.missiles.Javelin': {
    name: 'javelin',
    image: 'JAVELIN',
    desc: 'This length of metal is weighted to keep the spike at its tip foremost as it sails through the air.',
    price: 15,
    priceEach: true,
    strength: 15,
    damage: [2, 15],
  },
  'items.weapon.missiles.Shuriken': {
    name: 'shuriken',
    image: 'SHURIKEN',
    desc: 'Star-shaped pieces of metal with razor-sharp blades do significant damage when they hit a target. They can be thrown at very high rate.',
    price: 15,
    priceEach: true,
    strength: 13,
    damage: [2, 6],
  },
  'items.weapon.missiles.Tamahawk': {
    name: 'tomahawk',
    image: 'TOMAHAWK',
    desc: 'This throwing axe is not that heavy, but it still requires significant strength to be used effectively.',
    price: 20,
    priceEach: true,
    strength: 17,
    damage: [4, 20],
  },
  'plants.Dreamweed.Seed': {
    image: 'SEED_DREAMWEED',
  },
  'plants.Earthroot.Seed': {
    image: 'SEED_EARTHROOT',
  },
  'plants.Fadeleaf.Seed': {
    image: 'SEED_FADELEAF',
  },
  'plants.Firebloom.Seed': {
    image: 'SEED_FIREBLOOM',
  },
  'plants.Icecap.Seed': {
    image: 'SEED_ICECAP',
  },
  'plants.Plant.Seed': {
    stackable: true,
  },
  'plants.Rotberry.Seed': {
    image: 'SEED_ROTBERRY',
  },
  'plants.Sorrowmoss.Seed': {
    image: 'SEED_SORROWMOSS',
  },
  'plants.Sungrass.Seed': {
    image: 'SEED_SUNGRASS',
  },
}
