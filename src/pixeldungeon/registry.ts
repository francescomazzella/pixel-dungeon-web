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

/**
 * This port's classpath.
 *
 * `Bundle` restores a saved object by looking its Java class name up in
 * `@/java/registry`, and a class only lands in that table when its module is
 * evaluated. A module nobody imports is never evaluated, so every module holding
 * a persisted class must be imported here for its side effect.
 *
 * **A class missing from this list vanishes silently from saves.** `Bundle`
 * throws when asked to *store* an unregistered class, which is usually how the
 * omission surfaces.
 *
 * Import this module once, before any save is loaded.
 *
 * No upstream counterpart — Java finds these on the classpath.
 */

// root
import './Journal'

// actors
import './actors/blobs/Alchemy'
import './actors/blobs/ConfusionGas'
import './actors/blobs/Foliage'
import './actors/blobs/Fire'
import './actors/blobs/ParalyticGas'
import './actors/blobs/Regrowth'
import './actors/blobs/SacrificialFire'
import './actors/blobs/ToxicGas'
import './actors/blobs/Web'
import './actors/blobs/WaterOfAwareness'
import './actors/blobs/WaterOfHealth'
import './actors/blobs/WaterOfTransmutation'
import './actors/blobs/WellWater'
import './actors/buffs/Amok'
import './actors/buffs/Awareness'
import './actors/buffs/Barkskin'
import './actors/buffs/Blindness'
import './actors/buffs/Burning'
import './actors/buffs/Frost'
import './actors/buffs/GasesImmunity'
import './actors/buffs/Hunger'
import './actors/buffs/Invisibility'
import './actors/buffs/Levitation'
import './actors/buffs/MindVision'
import './actors/buffs/Ooze'
import './actors/buffs/Paralysis'
import './actors/buffs/Poison'
import './actors/buffs/Rage'
import './actors/buffs/Regeneration'
import './actors/buffs/Roots'
import './actors/buffs/Sleep'
import './actors/buffs/Terror'
import './actors/buffs/Vertigo'
import './actors/buffs/Slow'
import './actors/hero/Hero'
// Restoring a hero and starting a run read HeroClass through `late`.
import './actors/hero/HeroClass'
import './actors/mobs/Crab'
import './actors/mobs/Gnoll'
import './actors/mobs/Goo'
import './actors/mobs/Mimic'
import './actors/mobs/Piranha'
import './actors/mobs/Rat'
import './actors/mobs/Skeleton'
import './actors/mobs/Statue'
import './actors/mobs/Swarm'
import './actors/mobs/Thief'
import './actors/mobs/Wraith'

// items
import './items/DewVial'
import './items/Dewdrop'
import './items/Gold'
import './items/Bomb'
import './items/Honeypot'
import './items/MiscKinds'
import './items/food/ChargrilledMeat'
import './items/food/Food'
import './items/food/FrozenCarpaccio'
import './items/food/MysteryMeat'
import './items/food/OverpricedRation'
import './items/food/Pasty'
import './items/armor/ClothArmor'
import './items/bags/Keyring'
import './items/keys/GoldenKey'
import './items/keys/IronKey'
import './items/keys/Key'
import './items/keys/SkeletonKey'
// The kind list decides which colour each potion wears; Potion reads it through `late`.
import './items/potions/PotionKinds'
import './items/potions/PotionOfExperience'
import './items/potions/PotionOfFrost'
import './items/potions/PotionOfHealing'
import './items/potions/PotionOfInvisibility'
import './items/potions/PotionOfLevitation'
import './items/potions/PotionOfLiquidFlame'
import './items/potions/PotionOfMight'
import './items/potions/PotionOfMindVision'
import './items/potions/PotionOfParalyticGas'
import './items/potions/PotionOfPurity'
import './items/potions/PotionOfStrength'
import './items/potions/PotionOfToxicGas'
// The kind list decides which rune each scroll wears; Scroll reads it through `late`.
import './items/wands/Wand'
import './items/wands/WandKinds'
import './items/wands/WandOfAmok'
import './items/wands/WandOfAvalanche'
import './items/wands/WandOfBlink'
import './items/wands/WandOfDisintegration'
import './items/wands/WandOfFirebolt'
import './items/wands/WandOfFlock'
import './items/wands/WandOfLightning'
import './items/wands/WandOfMagicMissile'
import './items/wands/WandOfPoison'
import './items/wands/WandOfReach'
import './items/wands/WandOfRegrowth'
import './items/wands/WandOfSlowness'
import './items/wands/WandOfTeleportation'
import './items/rings/Ring'
import './items/rings/RingKinds'
import './items/rings/RingOfAccuracy'
import './items/rings/RingOfDetection'
import './items/rings/RingOfElements'
import './items/rings/RingOfEvasion'
import './items/rings/RingOfHaggler'
import './items/rings/RingOfHaste'
import './items/rings/RingOfHerbalism'
import './items/rings/RingOfMending'
import './items/rings/RingOfPower'
import './items/rings/RingOfSatiety'
import './items/rings/RingOfShadows'
import './items/rings/RingOfThorns'
import './items/scrolls/ScrollKinds'
import './items/scrolls/ScrollOfChallenge'
import './items/scrolls/ScrollOfEnchantment'
import './items/scrolls/ScrollOfIdentify'
import './items/scrolls/ScrollOfLullaby'
import './items/scrolls/ScrollOfMagicMapping'
import './items/scrolls/ScrollOfMirrorImage'
import './items/scrolls/ScrollOfPsionicBlast'
import './items/scrolls/ScrollOfRecharging'
import './items/scrolls/ScrollOfRemoveCurse'
import './items/scrolls/ScrollOfTeleportation'
import './items/scrolls/ScrollOfTerror'
import './items/scrolls/ScrollOfUpgrade'
import './items/scrolls/ScrollOfWipeOut'
import './items/armor/LeatherArmor'
import './items/armor/MailArmor'
import './items/armor/PlateArmor'
import './items/armor/ScaleArmor'
// Level springs traps through `late`; this is what binds them.
import './levels/traps/Traps'
import './items/weapon/melee/BattleAxe'
import './items/weapon/melee/Dagger'
import './items/weapon/melee/Glaive'
import './items/weapon/melee/Knuckles'
import './items/weapon/melee/Longsword'
import './items/weapon/melee/Mace'
import './items/weapon/melee/Quarterstaff'
import './items/weapon/melee/ShortSword'
import './items/weapon/melee/Spear'
import './items/weapon/melee/Sword'
import './items/weapon/melee/WarHammer'

// levels
import './levels/Room'
import './levels/SewerBossLevel'
import './levels/SewerLevel'
// The two late-bound effects: GameScene pools them, so nothing imports them
// at runtime and only this barrel makes them reachable through `late`.
import './actors/buffs/Cripple'
import './actors/buffs/Light'
import './effects/FloatingText'
import './effects/Ripple'
import './effects/particles/WindParticle'
import './effects/particles/FlowParticle'
import './levels/PrisonLevel'
import './levels/PrisonBossLevel'
import './levels/CavesLevel'
import './levels/CavesBossLevel'
import './levels/CityLevel'
import './levels/CityBossLevel'
import './levels/LastShopLevel'
import './levels/HallsLevel'
import './levels/HallsBossLevel'
import './levels/LastLevel'
import './items/weapon/enchantments/EnchantmentKinds'
import './actors/buffs/Bleeding'
import './actors/buffs/Combo'
import './actors/buffs/Fury'
import './actors/buffs/SnipersMark'
import './items/TomeOfMastery'
import './items/armor/ClassArmor'
import './items/armor/WarriorArmor'
import './items/armor/MageArmor'
import './items/armor/RogueArmor'
import './items/armor/HuntressArmor'
import './windows/WndChooseWay'
import './actors/buffs/Shadows'
import './items/weapon/missiles/MissileWeapon'
import './items/weapon/missiles/Dart'
import './items/weapon/missiles/CurareDart'
import './items/weapon/missiles/IncendiaryDart'
import './items/weapon/missiles/Shuriken'
import './items/weapon/missiles/Javelin'
import './items/weapon/missiles/Tamahawk'
import './items/weapon/missiles/Boomerang'
import './items/bags/SeedPouch'
import './items/bags/ScrollHolder'
import './items/bags/WandHolster'
import './actors/mobs/npcs/NPC'
import './actors/mobs/npcs/MirrorImage'
import './actors/mobs/npcs/Ghost'
import './actors/mobs/npcs/Wandmaker'
import './actors/mobs/npcs/Blacksmith'
import './actors/mobs/npcs/Imp'
import './actors/mobs/npcs/Shopkeeper'
import './actors/mobs/npcs/ImpShopkeeper'
import './actors/mobs/npcs/Bee'
import './actors/mobs/npcs/RatKing'
import './actors/mobs/npcs/Sheep'
import './windows/WndTradeItem'
import './items/Weightstone'
import './items/quest/DwarfToken'
import './items/quest/DarkGold'
import './items/quest/Pickaxe'
import './items/quest/CorpseDust'
import './items/quest/PhantomFish'
import './actors/mobs/FetidRat'
import './actors/mobs/CursePersonification'
import './items/quest/DriedRose'
import './items/quest/RatSkull'
import './items/armor/glyphs/GlyphKinds'
import './items/Amulet'
import './scenes/AmuletScene'
import './items/Torch'
import './items/ArmorKit'

// The plants come last. Seed extends Item and Plant needs Buff, so they have
// to be evaluated after the item and actor graphs are already built; loading
// them earlier catches Buff mid-definition. PlantKinds fills Generator's SEED
// row and so must follow the seeds themselves.
import './plants/Plant'
import './plants/Firebloom'
import './plants/Icecap'
import './plants/Sorrowmoss'
import './plants/Dreamweed'
import './plants/Sungrass'
import './plants/Earthroot'
import './plants/Fadeleaf'
import './plants/Rotberry'
import './plants/PlantKinds'

// The death path comes last too, and for the same reason: Ankh extends Item,
// Bones reaches Gold and Ring, and Rankings reaches Dungeon and Badges.
import './items/Ankh'
import './Bones'
import './Rankings'
import './windows/WndGame'
import './windows/WndResurrect'
import './scenes/RankingsScene'
import './scenes/BadgesScene'
import './scenes/AboutScene'
import './scenes/IntroScene'
import './windows/WndRanking'
