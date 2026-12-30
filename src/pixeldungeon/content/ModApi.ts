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

import { registerClass, replaceClass, typeForName } from '@/java/registry'
import { Random } from '@/watabou/utils/Random'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Char } from '@/pixeldungeon/actors/Char'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Mob } from '@/pixeldungeon/actors/mobs/Mob'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Item } from '@/pixeldungeon/items/Item'
import { Level } from '@/pixeldungeon/levels/Level'
import { RegularLevel } from '@/pixeldungeon/levels/RegularLevel'
import { Room, type PaintFn } from '@/pixeldungeon/levels/Room'
import { ClassArmor } from '@/pixeldungeon/items/armor/ClassArmor'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { Painter } from '@/pixeldungeon/levels/painters/Painter'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { MobSprite } from '@/pixeldungeon/sprites/MobSprite'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Content } from './Content'
import { DataMob } from './DataMob'
import { DataMobSprite } from './DataMobSprite'
import { Strings, text } from './Strings'

/**
 * What a code mod's `register(api)` is handed: the game's base classes to
 * extend, the services they lean on, and a way to name new classes so the
 * content and saves can find them.
 *
 * Nothing here is a sandbox. A code mod is ordinary code on this page and
 * can reach anything; this is the part meant to be used. Web addition
 * (PORTING.md, "Content as data").
 */
export interface ModApi {
  /** The mod's id: its classes are named `<id>:<Name>`. */
  readonly id: string
  /**
   * Names a class `<id>:<Name>`, so data and saves can name it. A mob
   * entry with that id spawns as this class, not as a DataMob.
   */
  registerClass(name: string, ctor: new () => object): void
  /**
   * Names a room type `<id>:<Name>`, painted by `paint` (Painter's helpers
   * draw with Terrain's tiles). Listing it in the mod's `levels.specials`
   * lets levels roll it.
   */
  registerRoom(name: string, paint: PaintFn): void
  readonly classes: {
    readonly Actor: typeof Actor
    readonly Char: typeof Char
    readonly Mob: typeof Mob
    readonly DataMob: typeof DataMob
    readonly Item: typeof Item
    readonly Buff: typeof Buff
    readonly CharSprite: typeof CharSprite
    readonly MobSprite: typeof MobSprite
    readonly DataMobSprite: typeof DataMobSprite
    /** For a level class of the mod's own: extend RegularLevel, name it, list it in `levels.floors`. */
    readonly Level: typeof Level
    readonly RegularLevel: typeof RegularLevel
    readonly Room: typeof Room
    /** For a class of the mod's own: its armour (`classArmor`), and the hero it fits. */
    readonly ClassArmor: typeof ClassArmor
    readonly Hero: typeof Hero
  }
  readonly game: {
    readonly Dungeon: typeof Dungeon
    readonly Level: typeof Level
    readonly Painter: typeof Painter
    /** The classes: `HeroClasses.has(hero, 'marksman')` asks for a trait. */
    readonly HeroClasses: typeof HeroClasses
    readonly Terrain: typeof Terrain
    readonly GLog: typeof GLog
    readonly Random: typeof Random
    readonly Content: typeof Content
    readonly Strings: typeof Strings
    readonly text: typeof text
  }
}

/** `replace`: a reload, whose classes take over their names (dev only). */
export function makeApi(id: string, replace = false): ModApi {
  return {
    id,
    registerClass(name, ctor) {
      if (!name.startsWith(id + ':')) {
        throw new Error(`Mod "${id}" can only name classes "${id}:..." (not "${name}")`)
      }
      // Installing, then starting: the first stays until the page restarts.
      if (replace) {
        replaceClass(name, ctor)
      } else if (typeForName(name) === undefined) {
        registerClass(name, ctor)
      }
    },
    registerRoom(name, paint) {
      if (!name.startsWith(id + ':')) {
        throw new Error(`Mod "${id}" can only name rooms "${id}:..." (not "${name}")`)
      }
      Room.addType(name as `${string}:${string}`, paint)
    },
    classes: {
      Actor,
      Char,
      Mob,
      DataMob,
      Item,
      Buff,
      CharSprite,
      MobSprite,
      DataMobSprite,
      Level,
      RegularLevel,
      Room,
      ClassArmor,
      Hero,
    },
    game: { Dungeon, Level, Painter, HeroClasses, Terrain, GLog, Random, Content, Strings, text },
  }
}
