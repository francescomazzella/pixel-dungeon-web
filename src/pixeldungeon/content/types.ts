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

/**
 * The shapes of content data: what a mob, an item, a table is, as numbers and
 * names rather than code. Classes are named by their upstream path below
 * `com.watabou.pixeldungeon` (`items.Gold`, `sprites.GnollSprite`,
 * `actors.buffs.Poison`), so data, saves and upstream stay in step.
 *
 * Web addition (PORTING.md, "Divergences"); no upstream counterpart.
 */

/** A damage range, rolled as upstream rolls it (`Random.NormalIntRange`). */
export type Range = readonly [min: number, max: number]

/** The AI state a mob starts in (`Mob.SLEEPEING` and the rest). */
export type MobStateName = 'SLEEPING' | 'HUNTING' | 'WANDERING' | 'FLEEING' | 'PASSIVE'

/** What a mob drops: one item class, or a draw from a Generator category. */
export type LootDef =
  { readonly item: string; readonly chance: number } | { readonly category: string; readonly chance: number }

export interface MobDef {
  readonly name?: string
  readonly description?: string
  /** A sprite class: `sprites.GnollSprite`. */
  readonly sprite?: string
  readonly hp?: number
  /** `defenseSkillBase`. */
  readonly defense?: number
  /** `attackSkill`, against anyone. */
  readonly attack?: number
  readonly damage?: Range
  /** `dr`: damage absorbed. */
  readonly armor?: number
  readonly exp?: number
  /** Past this hero level, no experience. */
  readonly maxLvl?: number
  readonly loot?: LootDef
  /** `baseSpeed`: 2 moves twice a turn. */
  readonly speed?: number
  /** Turns an attack takes. */
  readonly attackDelay?: number
  readonly flying?: boolean
  readonly state?: MobStateName
  /** Classes (buffs, blobs) it takes half damage from. */
  readonly resistances?: readonly string[]
  /** Classes it is immune to. */
  readonly immunities?: readonly string[]
  /**
   * Numbers a mob's own behaviour reads (`Mob.param`): Brute's
   * `enragedDamage`, say. Free-form, so a mod can tune them too.
   */
  readonly params?: Readonly<Record<string, number | Range>>
  /** A boss: `Bestiary.isBoss`, which badges and the journal read. */
  readonly boss?: boolean

  // ---- Behaviours, for a mob a mod adds (DataMob) ---------------------------

  /** Its look as data, in place of `sprite`. */
  readonly look?: LookDef
  /** `melee` (the default) closes in; `ranged` fires bolts from afar. */
  readonly ai?: 'melee' | 'ranged'
  /** A ranged mob's bolt. */
  readonly bolt?: BoltDef
  /** Flees once its health falls below this share of its maximum. */
  readonly fleeBelow?: number
  /** What its hits do, on top of the damage: melee and bolts alike. */
  readonly onHit?: readonly OnHitDef[]
}

/** The bolt styles a ranged mob can fire (`MagicMissile`). */
export const BOLTS = [
  'shadow',
  'fire',
  'earth',
  'poison',
  'force',
  'slowness',
  'foliage',
  'wool',
  'blueLight',
  'purpleLight',
  'whiteLight',
  'coldLight',
] as const

export interface BoltDef {
  readonly missile: (typeof BOLTS)[number]
  readonly damage: Range
}

/** A buff a hit lays on its target. */
export interface OnHitDef {
  /** A buff class: `actors.buffs.Poison`. */
  readonly buff: string
  /** Out of 1; always, if left out. */
  readonly chance?: number
  /** How long, for a buff that lasts; left out, the buff's own. */
  readonly duration?: number
}

/**
 * A sprite's frames as data (content/sprites.ts): its texture, the grid it
 * is cut into, and each animation by the sprite's field name (`idleAnim`).
 * What a sprite does besides -- zaps, particles, clones -- stays in code.
 */
export interface SpriteDef {
  readonly texture: string
  /** Width and height of a frame; the height is the texture's if left out. */
  readonly frame: readonly [width: number, height?: number]
  readonly anims: Readonly<Record<string, AnimDef>>
}

/** One animation: frames from the texture's grid, at a rate. */
export interface AnimDef {
  readonly fps: number
  readonly loop?: boolean
  readonly frames: readonly number[]
}

/** A mob's look: a texture cut into a grid, and its four (or five) animations. */
export interface LookDef {
  /** A game asset (`rat.png`) or a mod's image (`mymod:slime.png`). */
  readonly texture: string
  /** Width and height of one frame. */
  readonly frame: readonly [width: number, height: number]
  readonly idle: AnimDef
  readonly run: AnimDef
  readonly attack: AnimDef
  readonly die: AnimDef
  /** A ranged mob's casting; its attack, if left out. */
  readonly zap?: AnimDef
  /** The colour it bleeds, as 0xRRGGBB. */
  readonly blood?: number
}

/**
 * An item's entry: what upstream's item classes set in their constructors
 * and return from their constant methods. Ids are class paths below
 * `com.watabou.pixeldungeon.` (`items.weapon.melee.Sword`); a subclass's
 * entry is laid over its parent's.
 */
export interface ItemDef {
  readonly name?: string
  /** A picture on the item sheet, by its ItemSpriteSheet name (`SWORD`). */
  readonly image?: string | number
  readonly desc?: string
  readonly stackable?: boolean
  readonly unique?: boolean
  /** What it sells for: each, if `priceEach`, else the whole stack. */
  readonly price?: number
  readonly priceEach?: boolean
  /** Melee weapons and armor: their tier, which sets damage, armor and strength. */
  readonly tier?: number
  /** Melee weapons: accuracy and attack delay, as multipliers. */
  readonly accuracy?: number
  readonly delay?: number
  /** The strength it needs, where not the tier's. */
  readonly strength?: number
  /** Missile weapons: damage, least to most. */
  readonly damage?: Range
}

/** One weighted entry: `[weight, id]`. */
export type Weighted = readonly [weight: number, id: string]

/** Who spawns where (upstream's Bestiary). Mob ids are `content/mobs.ts` keys. */
export interface SpawnsDef {
  /** By depth. */
  readonly depths: Readonly<Record<number, readonly Weighted[]>>
  /** Any depth not listed. */
  readonly otherwise: readonly Weighted[]
  /** One in this many spawns comes out as its rare variant. */
  readonly rareOneIn: number
  /** A mob's rare variant, by id. */
  readonly rare: Readonly<Record<string, string>>
}

/** One row of the random item generator (upstream's Generator.Category). */
export interface LootCategoryDef {
  /** How likely this category is, before each roll halves it. */
  readonly prob: number
  /** The class every member extends: what sorts the backpack. */
  readonly superClass: string | null
  /** Item classes, weighted. */
  readonly items: readonly Weighted[]
}

/** What one depth is (content/levels.ts). */
export interface FloorDef {
  /** A level class: `levels.SewerLevel`, or a code mod's. */
  readonly level: string
  /** A boss's floor: locked stairs, no feelings, no Lloyd's beacon. */
  readonly boss?: boolean
  /** A shop in one of its rooms (a level built from rooms only). */
  readonly shop?: boolean
}

/** A patch of water or grass (upstream's `Patch.generate`). */
export interface PatchDef {
  /** The share of cells it starts on, 0 to 1. */
  readonly fill: number
  /** The fill on a level whose feeling is this (a wet level's water). */
  readonly feelingFill?: number
  /** Passes of smoothing, which clump it. */
  readonly smooth: number
}

/** The hidden traps a level built from rooms scatters, by weight. */
export const TRAPS = [
  'toxic',
  'fire',
  'paralytic',
  'poison',
  'alarm',
  'lightning',
  'gripping',
  'summoning',
] as const

/** How a level class looks and fills itself in, by its id (content/levels.ts). */
export interface RegionDef {
  /** Its tile sheet: a game asset (`tiles0.png`) or a mod's image. */
  readonly tiles?: string
  /** Its water's texture. */
  readonly waterTiles?: string
  readonly water?: PatchDef
  readonly grass?: PatchDef
  /** Trap weights, by kind; a kind left out keeps its weight. */
  readonly traps?: Readonly<Partial<Record<(typeof TRAPS)[number], number>>>
  /** Room sizes the map is split into, smallest and largest. */
  readonly rooms?: readonly [min: number, max: number]
}

/** The dungeon's floors and what fills them (upstream's Dungeon.newLevel and Room.SPECIALS). */
export interface LevelsDef {
  /** By depth. */
  readonly floors: Readonly<Record<number, FloorDef>>
  /** Any depth not listed (upstream: a dead end, which the record does not count). */
  readonly below: string
  /**
   * The special rooms a level may roll, upstream's or a code mod's
   * (`mymod:Shrine`): a new run shuffles them, and each level favours
   * those not used lately.
   */
  readonly specials: readonly string[]
  /** By level class id. */
  readonly regions: Readonly<Record<string, RegionDef>>
  /** What a region leaves out. */
  readonly defaults: Required<Omit<RegionDef, 'tiles' | 'waterTiles'>> &
    Pick<RegionDef, 'tiles' | 'waterTiles'>
}

/** What a mod lays over the levels: depths named replace, regions' fields named replace. */
export interface LevelsLayer {
  readonly floors?: Readonly<Record<number, FloorDef>>
  readonly below?: string
  readonly specials?: readonly string[]
  readonly regions?: Readonly<Record<string, RegionDef>>
}

/**
 * What sets a hero class apart in play, by name: upstream checks the class
 * itself at each place, and the data says which class does what.
 */
export const HERO_TRAITS = [
  /** Food heals a little (warrior). */
  'eatHeals',
  /** Food recharges wands a little (mage). */
  'eatRecharges',
  /** Missile weapons are clumsier (warrior). */
  'throwsBadly',
  /** Wands as melee weapons, faster recharge, and wand stats shown (mage). */
  'wands',
  /** Grows hungry more slowly (rogue). */
  'slowHunger',
  /** Strength to spare over the armour's turns into evasion (rogue). */
  'evasive',
  /** Knows a ring once it is put on (rogue). */
  'ringTouch',
  /** Can hold a missile weapon ready, as a weapon (rogue, huntress). */
  'throwsWeapons',
  /** Finds hidden things more readily (rogue). */
  'keenEyed',
  /** Missile weapons are surer and quicker, and spare strength adds to throws, not blows (huntress). */
  'marksman',
  /** Dew heals more (huntress). */
  'dewHeals',
  /** Senses monsters two cells away, through walls (huntress). */
  'senses',
] as const

export type HeroTrait = (typeof HERO_TRAITS)[number]

/** An item a hero starts with. */
export interface KitItemDef {
  /** An item class: `items.weapon.missiles.Dart`. */
  readonly item: string
  readonly quantity?: number
  /** Upgrades on top. */
  readonly upgrade?: number
}

/**
 * A hero class (content/heroes.ts): its words, looks, starting kit and
 * traits. Text is a key of the game's text, or the words themselves.
 */
export interface HeroClassDef {
  readonly title: string
  /** What the class window lists. */
  readonly perks: readonly string[]
  /** The hero's sprite sheet: a game asset (`warrior.png`) or a mod's image. */
  readonly sprite: string
  /** Its frame in `avatars.png`, as the start and surface screens show it. */
  readonly avatar: number
  /** Its icon (ui/Icons.ts), as the rankings show it. */
  readonly icon: string
  /** Its save files: the game, and each floor (`%d`, the depth). */
  readonly saveFile: string
  readonly depthFile: string
  /** Strength and health on top of the hero's. */
  readonly str?: number
  readonly hp?: number
  readonly armor: string
  readonly weapon: string
  readonly ring?: KitItemDef
  /** Into the backpack, in order. */
  readonly items: readonly KitItemDef[]
  /**
   * What the quickslot holds: one of the kit's items, by class. A stackable
   * one (darts) holds whatever of its kind the hero carries.
   */
  readonly quickslot?: string
  /** Items known from the start: `items.potions.PotionOfStrength`. */
  readonly known: readonly string[]
  /** What the Armor Kit makes of the hero's armour. */
  readonly classArmor: string
  /** The two the Tome of Mastery offers, in its order. */
  readonly subclasses: readonly [string, string]
  /** The order the class window describes them in, if not that. */
  readonly masteryTab?: readonly string[]
  /** The badge that starts each run with a Tome of Mastery. */
  readonly mastery?: string
  /** The badge that unlocks the class, and what the start screen says until then. */
  readonly unlockedBy?: string
  readonly unlockText?: string
  readonly traits: readonly HeroTrait[]
}

/** A way of fighting a hero takes with the Tome of Mastery. */
export interface SubClassDef {
  readonly title: string
  readonly desc: string
  /**
   * A buff class the hero gets on choosing it, for a code mod's subclass:
   * its behaviour. Buffs are saved with the hero.
   */
  readonly buff?: string
}
