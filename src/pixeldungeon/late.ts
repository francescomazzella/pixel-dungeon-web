/*
 * Pixel Dungeon Web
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

import type { Bestiary } from './actors/mobs/Bestiary'
import type { Dungeon } from './Dungeon'
import type { HeroClasses } from './actors/hero/HeroClass'
import type { Generator } from './items/Generator'
import type { Armor } from './items/armor/Armor'
import type { Gold } from './items/Gold'
import type { PotionKinds } from './items/potions/PotionKinds'
import type { Armor as EarthrootArmor } from './plants/Earthroot'
import type { StartScene } from './scenes/StartScene'
import type { PixelScene } from './scenes/PixelScene'
import type { TitleScene } from './scenes/TitleScene'
import type { Plant, Seed } from './plants/Plant'
import type { DewVial } from './items/DewVial'
import type { Dewdrop } from './items/Dewdrop'
import type { Ring } from './items/rings/Ring'
import type { RingKinds } from './items/rings/RingKinds'
import type { Resistance } from './items/rings/RingOfElements'
import type { Herbalism } from './items/rings/RingOfHerbalism'
import type { Light } from './actors/buffs/Light'
import type { Cripple } from './actors/buffs/Cripple'
import type { Buff } from './actors/buffs/Buff'
import type { Mob } from './actors/mobs/Mob'
import type { NPC } from './actors/mobs/npcs/NPC'
import type { WndTradeItem } from './windows/WndTradeItem'
import type { ImpShopkeeper } from './actors/mobs/npcs/ImpShopkeeper'
import type { Shopkeeper } from './actors/mobs/npcs/Shopkeeper'
import type { Imp } from './actors/mobs/npcs/Imp'
import type { Blacksmith } from './actors/mobs/npcs/Blacksmith'
import type { Wandmaker } from './actors/mobs/npcs/Wandmaker'
import type { RatSkull } from './items/quest/RatSkull'
import type { DriedRose } from './items/quest/DriedRose'
import type { CursePersonification } from './actors/mobs/CursePersonification'
import type { FetidRat } from './actors/mobs/FetidRat'
import type { Ghost } from './actors/mobs/npcs/Ghost'
import type { MirrorImage } from './actors/mobs/npcs/MirrorImage'
import type { Burning } from './actors/buffs/Burning'
import type { Frost } from './actors/buffs/Frost'
import type { Rejuvenation } from './items/rings/RingOfMending'
import type { Satiety } from './items/rings/RingOfSatiety'
import type { Wand } from './items/wands/Wand'
import type { WandKinds } from './items/wands/WandKinds'
import type { EnchantmentKinds } from './items/weapon/enchantments/EnchantmentKinds'
import type { GlyphKinds } from './items/armor/glyphs/GlyphKinds'
import type { Death } from './items/weapon/enchantments/Death'
import type { Leech } from './items/weapon/enchantments/Leech'
import type { Fire as FireEnchantment } from './items/weapon/enchantments/Fire'
import type { ScrollKinds } from './items/scrolls/ScrollKinds'
import type { Scroll } from './items/scrolls/Scroll'
import type { ScrollOfEnchantment } from './items/scrolls/ScrollOfEnchantment'
import type { ScrollOfUpgrade } from './items/scrolls/ScrollOfUpgrade'
import type { PotionOfStrength } from './items/potions/PotionOfStrength'
import type { PotionOfMight } from './items/potions/PotionOfMight'
import type { ChargrilledMeat } from './items/food/ChargrilledMeat'
import type { FrozenCarpaccio } from './items/food/FrozenCarpaccio'
import type { MysteryMeat } from './items/food/MysteryMeat'
import type { Amok } from './actors/buffs/Amok'
import type { Awareness } from './actors/buffs/Awareness'
import type { Toolbar } from './ui/Toolbar'
import type { SurfaceScene } from './scenes/SurfaceScene'
import type { WndOptions } from './windows/WndOptions'
import type { WndMessage } from './windows/WndMessage'
import type { DeadEndLevel } from './levels/DeadEndLevel'
import type { LloydsBeacon } from './items/LloydsBeacon'
import type { Acidic } from './actors/mobs/Acidic'
import type { Senior } from './actors/mobs/Senior'
import type { Shielded } from './actors/mobs/Shielded'
import type { Bandit } from './actors/mobs/Bandit'
import type { Albino } from './actors/mobs/Albino'
import type { Sheep } from './actors/mobs/npcs/Sheep'
import type { Regrowth } from './actors/blobs/Regrowth'
import type { RatKing } from './actors/mobs/npcs/RatKing'
import type { SacrificialFire } from './actors/blobs/SacrificialFire'
import type { Foliage } from './actors/blobs/Foliage'
import type { Bee } from './actors/mobs/npcs/Bee'
import type { Honeypot } from './items/Honeypot'
import type { Bomb } from './items/Bomb'
import type { ScrollOfWipeOut } from './items/scrolls/ScrollOfWipeOut'
import type { Boomerang } from './items/weapon/missiles/Boomerang'
import type { WaterOfTransmutation } from './actors/blobs/WaterOfTransmutation'
import type { WaterOfAwareness } from './actors/blobs/WaterOfAwareness'
import type { WaterOfHealth } from './actors/blobs/WaterOfHealth'
import type { WellWater } from './actors/blobs/WellWater'
import type { Alchemy } from './actors/blobs/Alchemy'
import type { ScrollOfRemoveCurse } from './items/scrolls/ScrollOfRemoveCurse'
import type { Blindness } from './actors/buffs/Blindness'
import type { MindVision } from './actors/buffs/MindVision'
import type { Rage } from './actors/buffs/Rage'
import type { Weapon } from './items/weapon/Weapon'
import type { MeleeWeapon } from './items/weapon/melee/MeleeWeapon'
import type { QuickSlot } from './ui/QuickSlot'
import type { DungeonTilemap } from './DungeonTilemap'
import type { GameScene } from './scenes/GameScene'
import type { Ankh } from './items/Ankh'
import type { Amulet } from './items/Amulet'
import type { WandOfBlink } from './items/wands/WandOfBlink'
import type { Bones } from './Bones'
import type { Rankings } from './Rankings'
import type { WndResurrect } from './windows/WndResurrect'
import type { WndGame } from './windows/WndGame'
import type { RankingsScene } from './scenes/RankingsScene'
import type { BadgesScene } from './scenes/BadgesScene'
import type { AboutScene } from './scenes/AboutScene'
import type { AmuletScene } from './scenes/AmuletScene'
import type { IntroScene } from './scenes/IntroScene'
import type { WndRanking } from './windows/WndRanking'
import type { BadgeBanner } from './effects/BadgeBanner'
import type { FloatingText } from './effects/FloatingText'
import type { Ripple } from './effects/Ripple'
import type { Wind } from './effects/particles/WindParticle'
import type { Flow } from './effects/particles/FlowParticle'
import type { Badges } from './Badges'
import type { RingOfHaggler } from './items/rings/RingOfHaggler'
import type { RingOfThorns } from './items/rings/RingOfThorns'
import type { InterlevelScene } from './scenes/InterlevelScene'
import type { Level } from './levels/Level'
import type { SewerLevel } from './levels/SewerLevel'
import type { SewerBossLevel } from './levels/SewerBossLevel'
import type { PrisonLevel } from './levels/PrisonLevel'
import type { PrisonBossLevel } from './levels/PrisonBossLevel'
import type { CavesLevel } from './levels/CavesLevel'
import type { CavesBossLevel } from './levels/CavesBossLevel'
import type { CityLevel } from './levels/CityLevel'
import type { CityBossLevel } from './levels/CityBossLevel'
import type { LastShopLevel } from './levels/LastShopLevel'
import type { HallsLevel } from './levels/HallsLevel'
import type { HallsBossLevel } from './levels/HallsBossLevel'
import type { LastLevel } from './levels/LastLevel'
import type { ScrollOfPsionicBlast } from './items/scrolls/ScrollOfPsionicBlast'
import type { WandOfFirebolt } from './items/wands/WandOfFirebolt'
import type { WandOfDisintegration } from './items/wands/WandOfDisintegration'
import type { Traps } from './levels/traps/Traps'
import type { Hero } from './actors/hero/Hero'
import type { Potion } from './items/potions/Potion'
import type { Room } from './levels/Room'
import type { Key } from './items/keys/Key'
import type { GoldenKey } from './items/keys/GoldenKey'
import type { IronKey } from './items/keys/IronKey'
import type { SkeletonKey } from './items/keys/SkeletonKey'
import type { SeedPouch } from './items/bags/SeedPouch'
import type { ScrollHolder } from './items/bags/ScrollHolder'
import type { WandHolster } from './items/bags/WandHolster'
import type { Seed as PlantSeed } from './plants/Plant'
import type { Food } from './items/food/Food'
import type { PotionOfHealing } from './items/potions/PotionOfHealing'
import type { WndBag } from './windows/WndBag'
import type { Barkskin } from './actors/buffs/Barkskin'
import type { Statistics } from './Statistics'
import type { Splash } from './effects/Splash'
import type { LightningTrap } from './levels/traps/LightningTrap'
import type { Warlock } from './actors/mobs/Warlock'
import type { Eye } from './actors/mobs/Eye'
import type { BurningFist } from './actors/mobs/Yog'
import type { MissileWeapon } from './items/weapon/missiles/MissileWeapon'
import type { Shadows } from './actors/buffs/Shadows'
import type { Thief } from './actors/mobs/Thief'
import type { ScrollOfMagicMapping } from './items/scrolls/ScrollOfMagicMapping'
import type { CellEmitter } from './effects/CellEmitter'
import type { Fury } from './actors/buffs/Fury'
import type { SnipersMark } from './actors/buffs/SnipersMark'
import type { TomeOfMastery } from './items/TomeOfMastery'
import type { WndChooseWay } from './windows/WndChooseWay'
import type { Combo } from './actors/buffs/Combo'
import type { ScrollOfRecharging } from './items/scrolls/ScrollOfRecharging'
import type { ClassArmor } from './items/armor/ClassArmor'
import type { WarriorArmor } from './items/armor/WarriorArmor'
import type { MageArmor } from './items/armor/MageArmor'
import type { RogueArmor } from './items/armor/RogueArmor'
import type { HuntressArmor } from './items/armor/HuntressArmor'
import type { Keyring } from './items/bags/Keyring'
import type { Mimic } from './actors/mobs/Mimic'
import type { Wraith } from './actors/mobs/Wraith'

/**
 * Late-bound class references for sprite base classes.
 *
 * The game logic calls GameScene statically (190 call sites upstream), and
 * GameScene constructs sprites. So if a sprite *base* class such as CharSprite
 * imported Level or DungeonTilemap, loading it would reach GameScene and then
 * one of its own subclasses, whose `extends` would run before the base existed
 * (PORTING.md, "A base class must not import its subclass"). Java's lazy class
 * initialisation hides this; ES modules do not.
 *
 * The same applies to `Char`, whose subclasses Bestiary imports.
 *
 * So sprite base classes import nothing from the game logic. They reach those
 * classes through here instead, at call time; each class binds itself when its
 * module loads. Only sprite base classes use this — everything else imports
 * normally.
 *
 * No upstream counterpart.
 */

interface LateBound {
  Level: typeof Level
  /** ItemSprite asks whether its heap's cell is visible. */
  Dungeon: typeof Dungeon
  DungeonTilemap: typeof DungeonTilemap
  /** Char asks whether it killed a boss; Bestiary imports every Mob subclass. */
  Bestiary: typeof Bestiary
  /** HeroSprite picks its sheet by class; HeroClass imports the starting items. */
  HeroClasses: typeof HeroClasses
  /** Item sorts the pack by category; Generator imports every item class. */
  Generator: typeof Generator
  /** Item refreshes the quickslot; QuickSlot is reached from GameScene. */
  QuickSlot: typeof QuickSlot
  /**
   * ItemSlot labels armour and weapons with their strength. It is reached from
   * GameScene, which Item imports, so a direct import would put Item's own
   * subclasses on a cycle back to Item.
   */
  Armor: typeof Armor
  Weapon: typeof Weapon
  MeleeWeapon: typeof MeleeWeapon
  /** WndBag shows the gold total as a Gold item, for the same reason. */
  Gold: typeof Gold
  /** Potion reads its kind list from here; the list imports every potion. */
  PotionKinds: typeof PotionKinds
  /** Scroll reads its kind list from here, for the same reason. */
  ScrollKinds: typeof ScrollKinds
  /** Wand reads its kind list from here, for the same reason. */
  WandKinds: typeof WandKinds
  /** Weapon.Enchantment.random rolls over these; they extend it. */
  EnchantmentKinds: typeof EnchantmentKinds
  /** Armor.Glyph.random rolls over these; they extend it. */
  GlyphKinds: typeof GlyphKinds
  /** The three enchantments the mob resistance tables name. */
  Death: typeof Death
  Leech: typeof Leech
  FireEnchantment: typeof FireEnchantment
  /** Dungeon saves the wand woods; Wand reaches Dungeon through GameScene. */
  Wand: typeof Wand
  /**
   * The dew pair closes a cycle if imported directly: both extend Item, and
   * Item -> Dungeon -> Level -> HighGrass is how the level graph reaches them,
   * so a static import has DewVial extending an Item that is still being
   * defined. Heap, HighGrass and SewerLevel all reach them through here.
   */
  Dewdrop: typeof Dewdrop
  DewVial: typeof DewVial
  /** Seed extends Item too, and Level holds the plants: the same hazard. */
  Plant: typeof Plant
  Seed: typeof Seed
  /** ExitButton goes back to the title, which puts the button on screen. */
  TitleScene: typeof TitleScene
  /** PixelDungeon.switchNoFade sets its noFade flag; PixelScene imports back. */
  PixelScene: typeof PixelScene
  /** Dungeon.init reads curClass off it; the real scene is far too heavy to import. */
  StartScene: typeof StartScene
  /** Hero's defenseProc soaks damage with it; the plants sit above Hero. */
  EarthrootArmor: typeof EarthrootArmor
  /** Ring reads its kind list from here, for the same reason. */
  RingKinds: typeof RingKinds
  /** Dungeon saves the ring gems; Belongings re-attaches their buffs on load. */
  Ring: typeof Ring
  /**
   * The death path, all of it reached from Hero.die, which sits as deep in the
   * Actor graph as anything in the game.
   *
   * Ankh extends Item, so it is the dew hazard again. Bones reaches Ring and
   * Gold; Rankings reaches Dungeon and Badges; WndResurrect calls back into
   * Hero.reallyDie, which is a plain two-way cycle. None of them can be
   * imported into Hero directly.
   */
  Ankh: typeof Ankh
  /** Hero checks for it on the way out; it is an Item, Hero is an Actor. */
  Amulet: typeof Amulet
  /** GameScene blinks the hero in after an ankh; WandOfBlink is a Wand. */
  WandOfBlink: typeof WandOfBlink
  Bones: typeof Bones
  Rankings: typeof Rankings
  WndResurrect: typeof WndResurrect
  /** The status pane's menu button opens it; it reaches the title and the levels. */
  WndGame: typeof WndGame
  /** WndGame goes to the rankings; the scene pulls in Archs and the windows. */
  RankingsScene: typeof RankingsScene
  /** The title's Badges button; the scene reaches Badges and the windows. */
  BadgesScene: typeof BadgesScene
  /** The title's About button, and the scroll before a hero's first descent. */
  AboutScene: typeof AboutScene
  /** The Amulet offers to end the game; it is an Item, this is a scene. */
  AmuletScene: typeof AmuletScene
  IntroScene: typeof IntroScene
  /** A rankings row opens it; it loads a whole saved run back in. */
  WndRanking: typeof WndRanking
  /** PixelScene shows an earned badge; both sit above it. */
  BadgeBanner: typeof BadgeBanner
  /** GameScene pools these for the damage numbers; it builds them. */
  FloatingText: typeof FloatingText
  /** GameScene pools these on its terrain layer. */
  Ripple: typeof Ripple
  /** Level.addVisuals hangs these over its chasms; both reach DungeonTilemap. */
  Wind: typeof Wind
  Flow: typeof Flow
  Badges: typeof Badges
  /** Badges asks whether these two rings are known yet; both are Items. */
  RingOfHaggler: typeof RingOfHaggler
  RingOfThorns: typeof RingOfThorns
  /**
   * The buffs whose duration RingOfElements shortens sit far below the rings
   * in the import graph -- Char imports the buffs, and Ring imports Char. They
   * reach it through `optionalLate`, so a build without the rings simply finds
   * no resistance.
   */
  Resistance: typeof Resistance
  /** Regeneration reads this one, and Hunger reads Satiety, for the same reason. */
  Rejuvenation: typeof Rejuvenation
  /** HighGrass reads this one, for the same reason. */
  Herbalism: typeof Herbalism
  Satiety: typeof Satiety
  /** Heap burns scrolls; Level imports Heap, and Scroll imports a buff. */
  Scroll: typeof Scroll
  /** Heap cooks mystery meat in fire and frost, for the same reason. */
  MysteryMeat: typeof MysteryMeat
  ChargrilledMeat: typeof ChargrilledMeat
  FrozenCarpaccio: typeof FrozenCarpaccio
  /** Level.create queues these on a quota; see there. */
  PotionOfStrength: typeof PotionOfStrength
  /** WandOfReach announces it by name, like the other three prizes. */
  PotionOfMight: typeof PotionOfMight
  ScrollOfUpgrade: typeof ScrollOfUpgrade
  ScrollOfEnchantment: typeof ScrollOfEnchantment
  /**
   * Level's field of view asks whether these are active. A buff extends Actor,
   * and Level sits in the Actor/Char/Level cluster, so importing one here makes
   * `class Buff extends Actor` run before Actor exists.
   */
  MindVision: typeof MindVision
  Awareness: typeof Awareness
  Toolbar: typeof Toolbar
  SurfaceScene: typeof SurfaceScene
  WndOptions: typeof WndOptions
  WndMessage: typeof WndMessage
  DeadEndLevel: typeof DeadEndLevel
  LloydsBeacon: typeof LloydsBeacon
  Acidic: typeof Acidic
  Senior: typeof Senior
  Shielded: typeof Shielded
  Bandit: typeof Bandit
  Albino: typeof Albino
  Sheep: typeof Sheep
  Regrowth: typeof Regrowth
  RatKing: typeof RatKing
  SacrificialFire: typeof SacrificialFire
  Foliage: typeof Foliage
  Bee: typeof Bee
  Honeypot: typeof Honeypot
  Bomb: typeof Bomb
  ScrollOfWipeOut: typeof ScrollOfWipeOut
  Boomerang: typeof Boomerang
  WaterOfTransmutation: typeof WaterOfTransmutation
  WaterOfAwareness: typeof WaterOfAwareness
  WaterOfHealth: typeof WaterOfHealth
  WellWater: typeof WellWater
  Alchemy: typeof Alchemy
  ScrollOfRemoveCurse: typeof ScrollOfRemoveCurse
  Blindness: typeof Blindness
  /** Dungeon.switchLevel keeps a lit hero's view; Light imports Dungeon back. */
  Light: typeof Light
  /** Chasm cripples a hero who falls; it sits under the whole actor graph. */
  Cripple: typeof Cripple
  Buff: typeof Buff
  /** The bounce glyph presses a mob differently from a hero. */
  Mob: typeof Mob
  /** Hero tells an NPC from an enemy; the multiplicity glyph summons one. */
  NPC: typeof NPC
  /** Shopkeeper, Hero and the toolbar open one; it reaches back to Shopkeeper. */
  WndTradeItem: typeof WndTradeItem
  /** ShopPainter places one on the last shop floor. */
  ImpShopkeeper: typeof ImpShopkeeper
  /** ShopPainter places one; WndTradeItem reopens its sell bag. */
  Shopkeeper: typeof Shopkeeper
  /** Monk and Golem feed its quest; the city floors spawn it; ImpSprite tells it apart. */
  Imp: typeof Imp
  /** Placed by BlacksmithPainter; Dungeon and CavesLevel drive its quest. */
  Blacksmith: typeof Blacksmith
  /** Dungeon and PrisonLevel drive its quest; WndWandmaker reads it. */
  Wandmaker: typeof Wandmaker
  /** Checked by the ghost quest. */
  RatSkull: typeof RatSkull
  /** Dropped and checked by the ghost quest. */
  DriedRose: typeof DriedRose
  /** Spawned by the ghost quest. */
  CursePersonification: typeof CursePersonification
  /** Spawned by the ghost quest. */
  FetidRat: typeof FetidRat
  /** CursePersonification dies back into one; WndSadGhost reads its quest. */
  Ghost: typeof Ghost
  MirrorImage: typeof MirrorImage
  /** Heap wakes a mimic alight or frozen; a Heap cannot import a Buff. */
  Burning: typeof Burning
  Frost: typeof Frost
  /** Dungeon.findPath lets these walk through traps, as flying does. */
  Amok: typeof Amok
  Rage: typeof Rage
  /**
   * CharSprite borrows a pooled emitter from the scene. GameScene builds the
   * sprites, so importing it here is exactly the cycle this module exists for.
   */
  GameScene: typeof GameScene
  /**
   * Level springs traps, and three of them seed a Blob — an Actor, which Level
   * sits upstream of. See levels/traps/Traps.ts.
   */
  Traps: typeof Traps
  /**
   * Dungeon.newLevel builds these; the level classes reach the painters and
   * rooms, which are downstream of Dungeon.
   */
  SewerLevel: typeof SewerLevel
  PrisonLevel: typeof PrisonLevel
  PrisonBossLevel: typeof PrisonBossLevel
  CavesLevel: typeof CavesLevel
  CavesBossLevel: typeof CavesBossLevel
  CityLevel: typeof CityLevel
  CityBossLevel: typeof CityBossLevel
  LastShopLevel: typeof LastShopLevel
  HallsLevel: typeof HallsLevel
  HallsBossLevel: typeof HallsBossLevel
  LastLevel: typeof LastLevel
  SewerBossLevel: typeof SewerBossLevel
  /** Goo resists it; Bestiary imports every mob, and the scroll reaches the buffs. */
  ScrollOfPsionicBlast: typeof ScrollOfPsionicBlast
  /** The fire elemental is immune to it; both are Items. */
  WandOfFirebolt: typeof WandOfFirebolt
  /** The King resists it; both are Items. */
  WandOfDisintegration: typeof WandOfDisintegration
  /** Chasm sends a falling hero down through it; Level imports Chasm. */
  InterlevelScene: typeof InterlevelScene
  /**
   * Dungeon.init builds the hero, and the game save stores the item labels and
   * the room types. Hero extends Char extends Actor, and Actor imports Dungeon;
   * Potion and Room sit downstream of Dungeon for the same reasons as above.
   */
  Hero: typeof Hero
  Potion: typeof Potion
  Room: typeof Room
  /**
   * The hero, his belongings, the status pane and the bag window look keys up.
   * A key is an Item, and Item sits upstream of all four.
   */
  Key: typeof Key
  GoldenKey: typeof GoldenKey
  IronKey: typeof IronKey
  SkeletonKey: typeof SkeletonKey
  Keyring: typeof Keyring
  HuntressArmor: typeof HuntressArmor
  RogueArmor: typeof RogueArmor
  MageArmor: typeof MageArmor
  /** ClassArmor.upgrade makes one; it extends ClassArmor. */
  WarriorArmor: typeof WarriorArmor
  /** The armour kit makes one; armour reaches the items. */
  ClassArmor: typeof ClassArmor
  /** Its charge effect shows when a battlemage's blow recharges his wand. */
  ScrollOfRecharging: typeof ScrollOfRecharging
  /** The gladiator's combo: Hero builds it on each melee hit. */
  Combo: typeof Combo
  /** The Tome of Mastery opens it; it calls back into the tome. */
  WndChooseWay: typeof WndChooseWay
  /** Tengu drops it; HeroClass gives it to an unlocked class. */
  TomeOfMastery: typeof TomeOfMastery
  /** The sniper's mark: Hero sets it and Item.cast reads it. */
  SnipersMark: typeof SnipersMark
  /** The berserker's fury: Hero reads it. */
  Fury: typeof Fury
  /** ItemSprite bursts coins with it; it reaches back to the sprites. */
  CellEmitter: typeof CellEmitter
  /** Hero.search marks a found secret with its discover(). */
  ScrollOfMagicMapping: typeof ScrollOfMagicMapping
  /** Burning takes the scroll a burning thief carries. */
  Thief: typeof Thief
  /** Hunger, Char and the field of view read it; buffs sit beneath them. */
  Shadows: typeof Shadows
  /** Item.cast and Weapon's factors read it; the missiles are weapons, which are items. */
  MissileWeapon: typeof MissileWeapon
  /** Upstream `Yog.BurningFist`: RingOfElements resists it. */
  BurningFist: typeof BurningFist
  /** RingOfElements resists it. */
  Eye: typeof Eye
  /** RingOfElements resists it. */
  Warlock: typeof Warlock
  /** RingOfElements resists its electricity; the rings load before the traps. */
  LightningTrap: typeof LightningTrap
  /** Heap.transmute splashes the pot. */
  Splash: typeof Splash
  /** Heap.transmute counts the potions cooked. */
  Statistics: typeof Statistics
  /** HighGrass armours a warden with it; level features sit beneath the buffs. */
  Barkskin: typeof Barkskin
  /** Bag.execute opens one; WndBag reaches the bags. */
  WndBag: typeof WndBag
  /** Level.drop turns it to gold under the no-healing challenge. */
  PotionOfHealing: typeof PotionOfHealing
  /** Level.drop turns food to gold under the no-food challenge. */
  Food: typeof Food
  /** Upstream `Plant.Seed`: the seed pouch grabs them. */
  PlantSeed: typeof PlantSeed
  WandHolster: typeof WandHolster
  ScrollHolder: typeof ScrollHolder
  /** WndBag, Badges and Level.drop recognise the pouches. */
  SeedPouch: typeof SeedPouch
  /**
   * A heap opens into one of these: a chest that was a mimic all along, a tomb
   * that lets a wraith out, a cursed skeleton that does the same. Level imports
   * Heap, and both mobs reach Level, so they come through here.
   */
  Mimic: typeof Mimic
  Wraith: typeof Wraith
}

const bound: Partial<LateBound> = {}

function need<K extends keyof LateBound>(name: K): LateBound[K] {
  const value = bound[name]
  if (value === undefined) {
    throw new Error(`late.${name} used before its module loaded`)
  }
  return value
}

export const late: LateBound = {
  get Level() {
    return need('Level')
  },
  get Dungeon() {
    return need('Dungeon')
  },
  get DungeonTilemap() {
    return need('DungeonTilemap')
  },
  get Bestiary() {
    return need('Bestiary')
  },
  get HeroClasses() {
    return need('HeroClasses')
  },
  get Generator() {
    return need('Generator')
  },
  get QuickSlot() {
    return need('QuickSlot')
  },
  get Armor() {
    return need('Armor')
  },
  get Weapon() {
    return need('Weapon')
  },
  get MeleeWeapon() {
    return need('MeleeWeapon')
  },
  get Gold() {
    return need('Gold')
  },
  get PotionKinds() {
    return need('PotionKinds')
  },
  get WandKinds() {
    return need('WandKinds')
  },
  get EnchantmentKinds() {
    return need('EnchantmentKinds')
  },
  get GlyphKinds() {
    return need('GlyphKinds')
  },
  get Death() {
    return need('Death')
  },
  get Leech() {
    return need('Leech')
  },
  get FireEnchantment() {
    return need('FireEnchantment')
  },
  get Wand() {
    return need('Wand')
  },
  get Dewdrop() {
    return need('Dewdrop')
  },
  get DewVial() {
    return need('DewVial')
  },
  get Plant() {
    return need('Plant')
  },
  get Seed() {
    return need('Seed')
  },
  get TitleScene() {
    return need('TitleScene')
  },
  get PixelScene() {
    return need('PixelScene')
  },
  get StartScene() {
    return need('StartScene')
  },
  get EarthrootArmor() {
    return need('EarthrootArmor')
  },
  get RingKinds() {
    return need('RingKinds')
  },
  get Ring() {
    return need('Ring')
  },
  get Resistance() {
    return need('Resistance')
  },
  get Rejuvenation() {
    return need('Rejuvenation')
  },
  get Herbalism() {
    return need('Herbalism')
  },
  get Satiety() {
    return need('Satiety')
  },
  get ScrollKinds() {
    return need('ScrollKinds')
  },
  get Scroll() {
    return need('Scroll')
  },
  get MysteryMeat() {
    return need('MysteryMeat')
  },
  get ChargrilledMeat() {
    return need('ChargrilledMeat')
  },
  get FrozenCarpaccio() {
    return need('FrozenCarpaccio')
  },
  get PotionOfStrength() {
    return need('PotionOfStrength')
  },
  get PotionOfMight() {
    return need('PotionOfMight')
  },
  get ScrollOfUpgrade() {
    return need('ScrollOfUpgrade')
  },
  get ScrollOfEnchantment() {
    return need('ScrollOfEnchantment')
  },
  get MindVision() {
    return need('MindVision')
  },
  get Awareness() {
    return need('Awareness')
  },
  get Blindness() {
    return need('Blindness')
  },
  get Light() {
    return need('Light')
  },
  get Cripple() {
    return need('Cripple')
  },
  get Buff() {
    return need('Buff')
  },
  get Mob() {
    return need('Mob')
  },
  get NPC() {
    return need('NPC')
  },
  get WndTradeItem() {
    return need('WndTradeItem')
  },
  get ImpShopkeeper() {
    return need('ImpShopkeeper')
  },
  get Shopkeeper() {
    return need('Shopkeeper')
  },
  get Imp() {
    return need('Imp')
  },
  get Blacksmith() {
    return need('Blacksmith')
  },
  get Wandmaker() {
    return need('Wandmaker')
  },
  get RatSkull() {
    return need('RatSkull')
  },
  get DriedRose() {
    return need('DriedRose')
  },
  get CursePersonification() {
    return need('CursePersonification')
  },
  get FetidRat() {
    return need('FetidRat')
  },
  get Ghost() {
    return need('Ghost')
  },
  get MirrorImage() {
    return need('MirrorImage')
  },
  get Burning() {
    return need('Burning')
  },
  get Frost() {
    return need('Frost')
  },
  get Amok() {
    return need('Amok')
  },
  get Rage() {
    return need('Rage')
  },
  get GameScene() {
    return need('GameScene')
  },
  get Traps() {
    return need('Traps')
  },
  get SewerLevel() {
    return need('SewerLevel')
  },
  get PrisonLevel() {
    return need('PrisonLevel')
  },
  get PrisonBossLevel() {
    return need('PrisonBossLevel')
  },
  get CavesLevel() {
    return need('CavesLevel')
  },
  get CavesBossLevel() {
    return need('CavesBossLevel')
  },
  get CityLevel() {
    return need('CityLevel')
  },
  get CityBossLevel() {
    return need('CityBossLevel')
  },
  get LastShopLevel() {
    return need('LastShopLevel')
  },
  get HallsLevel() {
    return need('HallsLevel')
  },
  get HallsBossLevel() {
    return need('HallsBossLevel')
  },
  get LastLevel() {
    return need('LastLevel')
  },
  get SewerBossLevel() {
    return need('SewerBossLevel')
  },
  get ScrollOfPsionicBlast() {
    return need('ScrollOfPsionicBlast')
  },
  get WandOfFirebolt() {
    return need('WandOfFirebolt')
  },
  get WandOfDisintegration() {
    return need('WandOfDisintegration')
  },
  get InterlevelScene() {
    return need('InterlevelScene')
  },
  get Hero() {
    return need('Hero')
  },
  get Potion() {
    return need('Potion')
  },
  get Room() {
    return need('Room')
  },
  get Key() {
    return need('Key')
  },
  get GoldenKey() {
    return need('GoldenKey')
  },
  get IronKey() {
    return need('IronKey')
  },
  get SkeletonKey() {
    return need('SkeletonKey')
  },
  get Keyring() {
    return need('Keyring')
  },
  get Toolbar() {
    return need('Toolbar')
  },
  get SurfaceScene() {
    return need('SurfaceScene')
  },
  get WndOptions() {
    return need('WndOptions')
  },
  get WndMessage() {
    return need('WndMessage')
  },
  get DeadEndLevel() {
    return need('DeadEndLevel')
  },
  get LloydsBeacon() {
    return need('LloydsBeacon')
  },
  get Acidic() {
    return need('Acidic')
  },
  get Senior() {
    return need('Senior')
  },
  get Shielded() {
    return need('Shielded')
  },
  get Bandit() {
    return need('Bandit')
  },
  get Albino() {
    return need('Albino')
  },
  get Sheep() {
    return need('Sheep')
  },
  get Regrowth() {
    return need('Regrowth')
  },
  get RatKing() {
    return need('RatKing')
  },
  get SacrificialFire() {
    return need('SacrificialFire')
  },
  get Foliage() {
    return need('Foliage')
  },
  get Bee() {
    return need('Bee')
  },
  get Honeypot() {
    return need('Honeypot')
  },
  get Bomb() {
    return need('Bomb')
  },
  get ScrollOfWipeOut() {
    return need('ScrollOfWipeOut')
  },
  get Boomerang() {
    return need('Boomerang')
  },
  get WaterOfTransmutation() {
    return need('WaterOfTransmutation')
  },
  get WaterOfAwareness() {
    return need('WaterOfAwareness')
  },
  get WaterOfHealth() {
    return need('WaterOfHealth')
  },
  get WellWater() {
    return need('WellWater')
  },
  get Alchemy() {
    return need('Alchemy')
  },
  get ScrollOfRemoveCurse() {
    return need('ScrollOfRemoveCurse')
  },
  get HuntressArmor() {
    return need('HuntressArmor')
  },
  get RogueArmor() {
    return need('RogueArmor')
  },
  get MageArmor() {
    return need('MageArmor')
  },
  get WarriorArmor() {
    return need('WarriorArmor')
  },
  get ClassArmor() {
    return need('ClassArmor')
  },
  get ScrollOfRecharging() {
    return need('ScrollOfRecharging')
  },
  get Combo() {
    return need('Combo')
  },
  get WndChooseWay() {
    return need('WndChooseWay')
  },
  get TomeOfMastery() {
    return need('TomeOfMastery')
  },
  get SnipersMark() {
    return need('SnipersMark')
  },
  get Fury() {
    return need('Fury')
  },
  get CellEmitter() {
    return need('CellEmitter')
  },
  get ScrollOfMagicMapping() {
    return need('ScrollOfMagicMapping')
  },
  get Thief() {
    return need('Thief')
  },
  get Shadows() {
    return need('Shadows')
  },
  get MissileWeapon() {
    return need('MissileWeapon')
  },
  get BurningFist() {
    return need('BurningFist')
  },
  get Eye() {
    return need('Eye')
  },
  get Warlock() {
    return need('Warlock')
  },
  get LightningTrap() {
    return need('LightningTrap')
  },
  get Splash() {
    return need('Splash')
  },
  get Statistics() {
    return need('Statistics')
  },
  get Barkskin() {
    return need('Barkskin')
  },
  get WndBag() {
    return need('WndBag')
  },
  get PotionOfHealing() {
    return need('PotionOfHealing')
  },
  get Food() {
    return need('Food')
  },
  get PlantSeed() {
    return need('PlantSeed')
  },
  get WandHolster() {
    return need('WandHolster')
  },
  get ScrollHolder() {
    return need('ScrollHolder')
  },
  get SeedPouch() {
    return need('SeedPouch')
  },
  get Mimic() {
    return need('Mimic')
  },
  get Wraith() {
    return need('Wraith')
  },
  get Ankh() {
    return need('Ankh')
  },
  get Amulet() {
    return need('Amulet')
  },
  get WandOfBlink() {
    return need('WandOfBlink')
  },
  get Bones() {
    return need('Bones')
  },
  get Rankings() {
    return need('Rankings')
  },
  get WndResurrect() {
    return need('WndResurrect')
  },
  get WndGame() {
    return need('WndGame')
  },
  get RankingsScene() {
    return need('RankingsScene')
  },
  get BadgesScene() {
    return need('BadgesScene')
  },
  get AboutScene() {
    return need('AboutScene')
  },
  get AmuletScene() {
    return need('AmuletScene')
  },
  get IntroScene() {
    return need('IntroScene')
  },
  get WndRanking() {
    return need('WndRanking')
  },
  get BadgeBanner() {
    return need('BadgeBanner')
  },
  get FloatingText() {
    return need('FloatingText')
  },
  get Ripple() {
    return need('Ripple')
  },
  get Wind() {
    return need('Wind')
  },
  get Flow() {
    return need('Flow')
  },
  get Badges() {
    return need('Badges')
  },
  get RingOfHaggler() {
    return need('RingOfHaggler')
  },
  get RingOfThorns() {
    return need('RingOfThorns')
  },
}

/**
 * The binding if its module has loaded, else null.
 *
 * `late.X` throws when unbound, which is right for a class that must be there.
 * Some lookups are asked speculatively — Level's field of view asks about
 * Awareness on every observe, whether or not anything can grant it — and those
 * use this instead.
 */
export function optionalLate<K extends keyof LateBound>(name: K): LateBound[K] | null {
  return (bound[name] as LateBound[K] | undefined) ?? null
}

/**
 * The names bound so far. Only for the test that checks the registry barrel
 * loads every module something reaches through here -- a name declared on
 * LateBound but never bound throws the first time the game asks for it, which
 * no test notices until a sprite is on screen.
 */
export function boundLateNames(): string[] {
  return Object.keys(bound).sort()
}

export function bindLate<K extends keyof LateBound>(name: K, value: LateBound[K]): void {
  bound[name] = value
}
