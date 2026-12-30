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
import type { Scene } from '@/watabou/noosa/Scene'
import { idiv, toInt } from '@/java/lang'
import type { NoArgType } from '@/java/lang'
import { skipped } from '@/java/notPorted'
import type { Bundlable, Bundle } from '@/watabou/utils/Bundle'
import { Random } from '@/watabou/utils/Random'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Char } from '@/pixeldungeon/actors/Char'
import type { Blob } from '@/pixeldungeon/actors/blobs/Blob'
import type { Mob } from '@/pixeldungeon/actors/mobs/Mob'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { Plant, Seed } from '@/pixeldungeon/plants/Plant'
import { Heap } from '@/pixeldungeon/items/Heap'
import type { Item } from '@/pixeldungeon/items/Item'
import { SparseArray } from '@/watabou/utils/SparseArray'
import { Challenges } from '@/pixeldungeon/Challenges'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { ShadowCaster } from '@/pixeldungeon/mechanics/ShadowCaster'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Assets } from '@/pixeldungeon/Assets'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { Statistics } from '@/pixeldungeon/Statistics'
import { Chasm } from './features/Chasm'
import { Door } from './features/Door'
import { HighGrass } from './features/HighGrass'
import { Painter } from './painters/Painter'
import { bindLate, late, optionalLate } from '@/pixeldungeon/late'
import { Terrain } from './Terrain'
import { text } from '@/pixeldungeon/content/Strings'
import { Content } from '@/pixeldungeon/content/Content'
import type { RegionDef } from '@/pixeldungeon/content/types'

export type Feeling = 'NONE' | 'CHASM' | 'WATER' | 'GRASS'

/**
 * A floor: the grid and its derived flag maps, the generation pipeline in
 * `create`, its mobs, heaps, plants and blobs, field of view, and what
 * happens when a cell is pressed.
 *
 * Cells are a single index, `y * WIDTH + x`. `pos / WIDTH` is integer division
 * upstream — see `idiv`.
 */
export abstract class Level implements Bundlable {
  public static readonly WIDTH = 32
  public static readonly HEIGHT = 32
  public static readonly LENGTH = Level.WIDTH * Level.HEIGHT

  public static readonly NEIGHBOURS4: readonly number[] = [-Level.WIDTH, +1, +Level.WIDTH, -1]
  public static readonly NEIGHBOURS8: readonly number[] = [
    +1,
    -1,
    +Level.WIDTH,
    -Level.WIDTH,
    +1 + Level.WIDTH,
    +1 - Level.WIDTH,
    -1 + Level.WIDTH,
    -1 - Level.WIDTH,
  ]
  public static readonly NEIGHBOURS9: readonly number[] = [
    0,
    +1,
    -1,
    +Level.WIDTH,
    -Level.WIDTH,
    +1 + Level.WIDTH,
    +1 - Level.WIDTH,
    -1 + Level.WIDTH,
    -1 - Level.WIDTH,
  ]

  protected static readonly TIME_TO_RESPAWN = 50

  public static resizingNeeded = false
  public static loadedMapSize = 0

  public map: number[] = new Array<number>(Level.LENGTH).fill(Terrain.WALL)
  public visited: boolean[] = new Array<boolean>(Level.LENGTH).fill(false)
  public mapped: boolean[] = new Array<boolean>(Level.LENGTH).fill(false)

  public viewDistance = Dungeon.isChallenged(Challenges.DARKNESS) ? 3 : 8

  public static fieldOfView: boolean[] = new Array<boolean>(Level.LENGTH).fill(false)

  public static passable: boolean[] = new Array<boolean>(Level.LENGTH).fill(false)
  public static losBlocking: boolean[] = new Array<boolean>(Level.LENGTH).fill(false)
  public static flamable: boolean[] = new Array<boolean>(Level.LENGTH).fill(false)
  public static secret: boolean[] = new Array<boolean>(Level.LENGTH).fill(false)
  public static solid: boolean[] = new Array<boolean>(Level.LENGTH).fill(false)
  public static avoid: boolean[] = new Array<boolean>(Level.LENGTH).fill(false)
  public static water: boolean[] = new Array<boolean>(Level.LENGTH).fill(false)
  public static pit: boolean[] = new Array<boolean>(Level.LENGTH).fill(false)

  public static discoverable: boolean[] = new Array<boolean>(Level.LENGTH).fill(false)

  public feeling: Feeling = 'NONE'

  public entrance = 0
  public exit = 0

  public mobs = new Set<Mob>()
  public blobs = new Map<NoArgType<Blob>, Blob>()

  public heaps = new SparseArray<Heap>()

  public plants = new SparseArray<Plant>()

  protected itemsToSpawn: Item[] = []

  public color1 = 0x004400
  public color2 = 0x88cc44

  protected static pitRoomNeeded = false
  protected static weakFloorCreated = false

  private static get TXT_HIDDEN_PLATE_CLICKS(): string {
    return text('levels.Level.TXT_HIDDEN_PLATE_CLICKS')
  }

  private static readonly MAP = 'map'
  private static readonly VISITED = 'visited'
  private static readonly MAPPED = 'mapped'
  private static readonly ENTRANCE = 'entrance'
  private static readonly EXIT = 'exit'
  private static readonly HEAPS = 'heaps'
  private static readonly PLANTS = 'plants'
  private static readonly MOBS = 'mobs'
  private static readonly BLOBS = 'blobs'

  public create(): void {
    Level.resizingNeeded = false

    this.map = new Array<number>(Level.LENGTH).fill(0)
    this.visited = new Array<boolean>(Level.LENGTH).fill(false)
    this.mapped = new Array<boolean>(Level.LENGTH).fill(false)

    this.mobs = new Set<Mob>()
    this.heaps = new SparseArray<Heap>()
    this.blobs = new Map<NoArgType<Blob>, Blob>()
    this.plants = new SparseArray<Plant>()
    // itemsToSpawn is deliberately NOT reset here. Upstream initialises it at
    // its declaration only, and HallsLevel seeds a torch into it *before*
    // calling super.create() -- clearing it here silently ate that torch.

    if (!Dungeon.bossLevel()) {
      // The quota items come through `late`: they are Items whose modules
      // reach buffs, and buffs are Actors, which Level sits upstream of.
      this.addItemToSpawn(late.Generator.random('FOOD'))
      if (Dungeon.posNeeded()) {
        this.addItemToSpawn(new late.PotionOfStrength())
        Dungeon.potionOfStrength++
      }
      if (Dungeon.souNeeded()) {
        this.addItemToSpawn(new late.ScrollOfUpgrade())
        Dungeon.scrollsOfUpgrade++
      }
      if (Dungeon.soeNeeded()) {
        this.addItemToSpawn(new late.ScrollOfEnchantment())
        Dungeon.scrollsOfEnchantment++
      }

      if (Dungeon.depth > 1) {
        switch (Random.Int(10)) {
          case 0:
            if (!Dungeon.bossLevelAt(Dungeon.depth + 1)) {
              this.feeling = 'CHASM'
            }
            break
          case 1:
            this.feeling = 'WATER'
            break
          case 2:
            this.feeling = 'GRASS'
            break
        }
      }
    }

    const pitNeeded = Dungeon.depth > 1 && Level.weakFloorCreated

    do {
      this.map.fill(this.feeling === 'CHASM' ? Terrain.CHASM : Terrain.WALL)

      Level.pitRoomNeeded = pitNeeded
      Level.weakFloorCreated = false
    } while (!this.build())
    this.decorate()

    this.buildFlagMaps()
    this.cleanWalls()

    this.createMobs()
    this.createItems()
  }

  public reset(): void {
    for (const mob of [...this.mobs]) {
      if (!mob.reset()) {
        this.mobs.delete(mob)
      }
    }
    this.createMobs()
  }

  public restoreFromBundle(bundle: Bundle): void {
    this.mobs = new Set<Mob>()
    this.heaps = new SparseArray<Heap>()
    this.blobs = new Map<NoArgType<Blob>, Blob>()
    this.plants = new SparseArray<Plant>()

    this.map = bundle.getIntArray(Level.MAP) ?? this.map
    this.visited = bundle.getBooleanArray(Level.VISITED) ?? this.visited
    this.mapped = bundle.getBooleanArray(Level.MAPPED) ?? this.mapped

    this.entrance = bundle.getInt(Level.ENTRANCE)
    this.exit = bundle.getInt(Level.EXIT)

    Level.weakFloorCreated = false

    this.adjustMapSize()

    for (const h of bundle.getCollection(Level.HEAPS)) {
      const heap = h as Heap
      if (Level.resizingNeeded) {
        heap.pos = this.adjustPos(heap.pos)
      }
      this.heaps.put(heap.pos, heap)
    }

    for (const pl of bundle.getCollection(Level.PLANTS)) {
      const plant = pl as Plant | null
      if (plant !== null) {
        if (Level.resizingNeeded) {
          plant.pos = this.adjustPos(plant.pos)
        }
        this.plants.put(plant.pos, plant)
      }
    }

    for (const m of bundle.getCollection(Level.MOBS)) {
      const mob = m as Mob | null
      if (mob !== null) {
        if (Level.resizingNeeded) {
          mob.pos = this.adjustPos(mob.pos)
        }
        this.mobs.add(mob)
      }
    }

    for (const b of bundle.getCollection(Level.BLOBS)) {
      const blob = b as Blob
      this.blobs.set(blob.constructor as NoArgType<Blob>, blob)
    }

    this.buildFlagMaps()
    this.cleanWalls()
  }

  public storeInBundle(bundle: Bundle): void {
    bundle.put(Level.MAP, this.map)
    bundle.put(Level.VISITED, this.visited)
    bundle.put(Level.MAPPED, this.mapped)
    bundle.put(Level.ENTRANCE, this.entrance)
    bundle.put(Level.EXIT, this.exit)
    bundle.put(Level.HEAPS, this.heaps.values())
    bundle.put(Level.PLANTS, this.plants.values())
    bundle.put(Level.MOBS, this.mobs)
    bundle.put(Level.BLOBS, this.blobs.values())
  }

  public tunnelTile(): number {
    return this.feeling === 'CHASM' ? Terrain.EMPTY_SP : Terrain.EMPTY
  }

  /** For levels saved before 1.6.3, which used a smaller map. */
  private adjustMapSize(): void {
    if (this.map.length < Level.LENGTH) {
      Level.resizingNeeded = true
      Level.loadedMapSize = toInt(Math.sqrt(this.map.length))

      const map = new Array<number>(Level.LENGTH).fill(Terrain.WALL)
      const visited = new Array<boolean>(Level.LENGTH).fill(false)
      const mapped = new Array<boolean>(Level.LENGTH).fill(false)

      const size = Level.loadedMapSize
      for (let i = 0; i < size; i++) {
        for (let j = 0; j < size; j++) {
          map[i * Level.WIDTH + j] = this.map[i * size + j]
          visited[i * Level.WIDTH + j] = this.visited[i * size + j]
          mapped[i * Level.WIDTH + j] = this.mapped[i * size + j]
        }
      }

      this.map = map
      this.visited = visited
      this.mapped = mapped

      this.entrance = this.adjustPos(this.entrance)
      this.exit = this.adjustPos(this.exit)
    } else {
      Level.resizingNeeded = false
    }
  }

  public adjustPos(pos: number): number {
    return idiv(pos, Level.loadedMapSize) * Level.WIDTH + (pos % Level.loadedMapSize)
  }

  /**
   * This level's region in the content (content/levels.ts), by its class:
   * its textures, water, grass, traps and room sizes. Web addition
   * (PORTING.md, "Content as data"): upstream overrides tilesTex, water and
   * the rest in each level class.
   */
  public region(): Required<RegionDef> {
    return Content.region(Content.idOf(this))
  }

  public tilesTex(): string | null {
    return this.region().tiles
  }

  public waterTex(): string | null {
    return this.region().waterTiles
  }

  protected abstract build(): boolean

  protected abstract decorate(): void

  protected abstract createMobs(): void

  protected abstract createItems(): void

  public nMobs(): number {
    return 0
  }

  /**
   * Upstream returns an anonymous `Actor` subclass closing over the level; a
   * local class does the same here.
   */
  public respawner(): Actor | null {
    const level = this
    // A class *expression*, not a declaration. Level sits in an import cycle
    // (Level -> Actor -> Dungeon -> Level), and when the graph is entered at
    // Actor, a class declaration nested in a method resolves `extends` against a
    // binding that is still undefined, while an expression reads it live at call
    // time. See PORTING.md, "Subclass through a class expression inside a cycle".
    const Respawner = class extends Actor {
      protected override act(): boolean {
        if (level.mobs.size < level.nMobs()) {
          // Bestiary imports every Mob subclass, and those reach Actor; importing
          // it here would make loading Actor first evaluate Char before Actor
          // exists (PORTING.md, "A base class must not import its subclass").
          const mob = late.Bestiary.mutable(Dungeon.depth)
          mob.state = mob.WANDERING
          mob.pos = level.randomRespawnCell()
          if (Dungeon.hero !== null && Dungeon.hero.isAlive() && mob.pos !== -1) {
            GameScene.addMob(mob)
            if (Statistics.amuletObtained) {
              mob.beckon(Dungeon.hero.pos)
            }
          }
        }

        this.spend(
          Dungeon.nightMode || Statistics.amuletObtained ? Level.TIME_TO_RESPAWN / 2 : Level.TIME_TO_RESPAWN,
        )
        return true
      }
    }

    return new Respawner()
  }

  public randomRespawnCell(): number {
    let cell: number
    do {
      cell = Random.Int(Level.LENGTH)
    } while (!Level.passable[cell] || Dungeon.visible[cell] || Actor.findChar(cell) !== null)
    return cell
  }

  public tileName(tile: number): string {
    if (tile >= Terrain.WATER_TILES) {
      return this.tileName(Terrain.WATER)
    }

    if (tile !== Terrain.CHASM && (Terrain.flags[tile] & Terrain.PIT) !== 0) {
      return this.tileName(Terrain.CHASM)
    }

    switch (tile) {
      case Terrain.CHASM:
        return text('levels.Level.tileName.CHASM')
      case Terrain.EMPTY:
      case Terrain.EMPTY_SP:
      case Terrain.EMPTY_DECO:
      case Terrain.SECRET_TOXIC_TRAP:
      case Terrain.SECRET_FIRE_TRAP:
      case Terrain.SECRET_PARALYTIC_TRAP:
      case Terrain.SECRET_POISON_TRAP:
      case Terrain.SECRET_ALARM_TRAP:
      case Terrain.SECRET_LIGHTNING_TRAP:
        return text('levels.Level.tileName.SECRET_LIGHTNING_TRAP')
      case Terrain.GRASS:
        return text('levels.Level.tileName.GRASS')
      case Terrain.WATER:
        return text('levels.Level.tileName.WATER')
      case Terrain.WALL:
      case Terrain.WALL_DECO:
      case Terrain.SECRET_DOOR:
        return text('levels.Level.tileName.SECRET_DOOR')
      case Terrain.DOOR:
        return text('levels.Level.tileName.DOOR')
      case Terrain.OPEN_DOOR:
        return text('levels.Level.tileName.OPEN_DOOR')
      case Terrain.ENTRANCE:
        return text('levels.Level.tileName.ENTRANCE')
      case Terrain.EXIT:
        return text('levels.Level.tileName.EXIT')
      case Terrain.EMBERS:
        return text('levels.Level.tileName.EMBERS')
      case Terrain.LOCKED_DOOR:
        return text('levels.Level.tileName.LOCKED_DOOR')
      case Terrain.PEDESTAL:
        return text('levels.Level.tileName.PEDESTAL')
      case Terrain.BARRICADE:
        return text('levels.Level.tileName.BARRICADE')
      case Terrain.HIGH_GRASS:
        return text('levels.Level.tileName.HIGH_GRASS')
      case Terrain.LOCKED_EXIT:
        return text('levels.Level.tileName.LOCKED_EXIT')
      case Terrain.UNLOCKED_EXIT:
        return text('levels.Level.tileName.UNLOCKED_EXIT')
      case Terrain.SIGN:
        return text('levels.Level.tileName.SIGN')
      case Terrain.WELL:
        return text('levels.Level.tileName.WELL')
      case Terrain.EMPTY_WELL:
        return text('levels.Level.tileName.EMPTY_WELL')
      case Terrain.STATUE:
      case Terrain.STATUE_SP:
        return text('levels.Level.tileName.STATUE_SP')
      case Terrain.TOXIC_TRAP:
        return text('levels.Level.tileName.TOXIC_TRAP')
      case Terrain.FIRE_TRAP:
        return text('levels.Level.tileName.FIRE_TRAP')
      case Terrain.PARALYTIC_TRAP:
        return text('levels.Level.tileName.PARALYTIC_TRAP')
      case Terrain.POISON_TRAP:
        return text('levels.Level.tileName.POISON_TRAP')
      case Terrain.ALARM_TRAP:
        return text('levels.Level.tileName.ALARM_TRAP')
      case Terrain.LIGHTNING_TRAP:
        return text('levels.Level.tileName.LIGHTNING_TRAP')
      case Terrain.GRIPPING_TRAP:
        return text('levels.Level.tileName.GRIPPING_TRAP')
      case Terrain.SUMMONING_TRAP:
        return text('levels.Level.tileName.SUMMONING_TRAP')
      case Terrain.INACTIVE_TRAP:
        return text('levels.Level.tileName.INACTIVE_TRAP')
      case Terrain.BOOKSHELF:
        return text('levels.Level.tileName.BOOKSHELF')
      case Terrain.ALCHEMY:
        return text('levels.Level.tileName.ALCHEMY')
      default:
        return text('levels.Level.tileName.default')
    }
  }

  public tileDesc(tile: number): string {
    switch (tile) {
      case Terrain.CHASM:
        return text('levels.Level.tileDesc.CHASM')
      case Terrain.WATER:
        return text('levels.Level.tileDesc.WATER')
      case Terrain.ENTRANCE:
        return text('levels.Level.tileDesc.ENTRANCE')
      case Terrain.EXIT:
      case Terrain.UNLOCKED_EXIT:
        return text('levels.Level.tileDesc.UNLOCKED_EXIT')
      case Terrain.EMBERS:
        return text('levels.Level.tileDesc.EMBERS')
      case Terrain.HIGH_GRASS:
        return text('levels.Level.tileDesc.HIGH_GRASS')
      case Terrain.LOCKED_DOOR:
        return text('levels.Level.tileDesc.LOCKED_DOOR')
      case Terrain.LOCKED_EXIT:
        return text('levels.Level.tileDesc.LOCKED_EXIT')
      case Terrain.BARRICADE:
        return text('levels.Level.tileDesc.BARRICADE')
      case Terrain.SIGN:
        return text('levels.Level.tileDesc.SIGN')
      case Terrain.TOXIC_TRAP:
      case Terrain.FIRE_TRAP:
      case Terrain.PARALYTIC_TRAP:
      case Terrain.POISON_TRAP:
      case Terrain.ALARM_TRAP:
      case Terrain.LIGHTNING_TRAP:
      case Terrain.GRIPPING_TRAP:
      case Terrain.SUMMONING_TRAP:
        return text('levels.Level.tileDesc.SUMMONING_TRAP')
      case Terrain.INACTIVE_TRAP:
        return text('levels.Level.tileDesc.INACTIVE_TRAP')
      case Terrain.STATUE:
      case Terrain.STATUE_SP:
        return text('levels.Level.tileDesc.STATUE_SP')
      case Terrain.ALCHEMY:
        return text('levels.Level.tileDesc.ALCHEMY')
      case Terrain.EMPTY_WELL:
        return text('levels.Level.tileDesc.EMPTY_WELL')
      default:
        if (tile >= Terrain.WATER_TILES) {
          return this.tileDesc(Terrain.WATER)
        }
        if ((Terrain.flags[tile] & Terrain.PIT) !== 0) {
          return this.tileDesc(Terrain.CHASM)
        }
        return text('levels.Level.tileDesc.default')
    }
  }

  public randomDestination(): number {
    let cell: number
    do {
      cell = Random.Int(Level.LENGTH)
    } while (!Level.passable[cell])
    return cell
  }

  /** Derives the boolean grids from `map`, seals the border, and stitches water and chasm tiles. */
  protected buildFlagMaps(): void {
    const { map } = this
    const { WIDTH, LENGTH } = Level

    for (let i = 0; i < LENGTH; i++) {
      const flags = Terrain.flags[map[i]]
      Level.passable[i] = (flags & Terrain.PASSABLE) !== 0
      Level.losBlocking[i] = (flags & Terrain.LOS_BLOCKING) !== 0
      Level.flamable[i] = (flags & Terrain.FLAMABLE) !== 0
      Level.secret[i] = (flags & Terrain.SECRET) !== 0
      Level.solid[i] = (flags & Terrain.SOLID) !== 0
      Level.avoid[i] = (flags & Terrain.AVOID) !== 0
      Level.water[i] = (flags & Terrain.LIQUID) !== 0
      Level.pit[i] = (flags & Terrain.PIT) !== 0
    }

    // The border is never walkable — this is what keeps PathFinder's neighbour
    // lookups from running off the ends of the arrays.
    const lastRow = LENGTH - WIDTH
    for (let i = 0; i < WIDTH; i++) {
      Level.passable[i] = Level.avoid[i] = false
      Level.passable[lastRow + i] = Level.avoid[lastRow + i] = false
    }
    for (let i = WIDTH; i < lastRow; i += WIDTH) {
      Level.passable[i] = Level.avoid[i] = false
      Level.passable[i + WIDTH - 1] = Level.avoid[i + WIDTH - 1] = false
    }

    for (let i = WIDTH; i < LENGTH - WIDTH; i++) {
      if (Level.water[i]) {
        map[i] = this.getWaterTile(i)
      }

      if (Level.pit[i]) {
        if (!Level.pit[i - WIDTH]) {
          const c = map[i - WIDTH]
          if (c === Terrain.EMPTY_SP || c === Terrain.STATUE_SP) {
            map[i] = Terrain.CHASM_FLOOR_SP
          } else if (Level.water[i - WIDTH]) {
            map[i] = Terrain.CHASM_WATER
          } else if ((Terrain.flags[c] & Terrain.UNSTITCHABLE) !== 0) {
            map[i] = Terrain.CHASM_WALL
          } else {
            map[i] = Terrain.CHASM_FLOOR
          }
        }
      }
    }
  }

  /** Picks the water tile whose shoreline matches the four neighbours. */
  private getWaterTile(pos: number): number {
    let t = Terrain.WATER_TILES
    for (let j = 0; j < Level.NEIGHBOURS4.length; j++) {
      if ((Terrain.flags[this.map[pos + Level.NEIGHBOURS4[j]]] & Terrain.UNSTITCHABLE) !== 0) {
        t += 1 << j
      }
    }
    return t
  }

  public destroy(pos: number): void {
    if ((Terrain.flags[this.map[pos]] & Terrain.UNSTITCHABLE) === 0) {
      Level.set(pos, Terrain.EMBERS)
    } else {
      let flood = false
      for (let j = 0; j < Level.NEIGHBOURS4.length; j++) {
        if (Level.water[pos + Level.NEIGHBOURS4[j]]) {
          flood = true
          break
        }
      }
      if (flood) {
        Level.set(pos, this.getWaterTile(pos))
      } else {
        Level.set(pos, Terrain.EMBERS)
      }
    }
  }

  /**
   * Marks which cells can ever be seen: anything with a non-wall neighbour that
   * is not entirely surrounded by chasm. Solid rock deep inside the walls stays
   * undiscoverable, so the fog of war never reveals it.
   */
  private cleanWalls(): void {
    const { map } = this
    const { LENGTH, NEIGHBOURS9 } = Level

    for (let i = 0; i < LENGTH; i++) {
      let d = false

      for (let j = 0; j < NEIGHBOURS9.length; j++) {
        const n = i + NEIGHBOURS9[j]
        if (n >= 0 && n < LENGTH && map[n] !== Terrain.WALL && map[n] !== Terrain.WALL_DECO) {
          d = true
          break
        }
      }

      if (d) {
        d = false

        for (let j = 0; j < NEIGHBOURS9.length; j++) {
          const n = i + NEIGHBOURS9[j]
          if (n >= 0 && n < LENGTH && !Level.pit[n]) {
            d = true
            break
          }
        }
      }

      Level.discoverable[i] = d
    }
  }

  /** Writes a cell on the current level and updates its flags in place. */
  public static set(cell: number, terrain: number): void {
    Painter.set(Dungeon.level, cell, terrain)

    const flags = Terrain.flags[terrain]
    Level.passable[cell] = (flags & Terrain.PASSABLE) !== 0
    Level.losBlocking[cell] = (flags & Terrain.LOS_BLOCKING) !== 0
    Level.flamable[cell] = (flags & Terrain.FLAMABLE) !== 0
    Level.secret[cell] = (flags & Terrain.SECRET) !== 0
    Level.solid[cell] = (flags & Terrain.SOLID) !== 0
    Level.avoid[cell] = (flags & Terrain.AVOID) !== 0
    Level.pit[cell] = (flags & Terrain.PIT) !== 0
    Level.water[cell] = terrain === Terrain.WATER || terrain >= Terrain.WATER_TILES
  }

  /** Couch a seed at `pos`, replacing whatever already grew there. */
  public plant(seed: Seed, pos: number): Plant {
    const existing = this.plants.get(pos)
    if (existing !== null) {
      // Withering reaches Dungeon.level, which is null while a level is being
      // built (Dungeon.newLevel). Upstream throws there -- the garden painter
      // can plant both its bushes on one cell -- so a level under construction
      // just replaces the plant.
      if ((Dungeon.level as Level | null) === this) {
        existing.wither()
      } else {
        this.uproot(pos)
      }
    }

    const plant = seed.couch(pos)
    this.plants.put(pos, plant)

    GameScene.addPlant(plant)

    return plant
  }

  public uproot(pos: number): void {
    this.plants.delete(pos)
  }

  /**
   * The level's own ambience, added once as the scene is built: a draught over
   * every chasm cell, and a waterfall wherever water spills into one.
   *
   * The particles come through `late` -- they reach DungeonTilemap, and Level
   * sits under it.
   */
  public addVisuals(scene: Scene): void {
    for (let i = 0; i < Level.LENGTH; i++) {
      if (Level.pit[i]) {
        scene.add(new late.Wind(i))
        if (i >= Level.WIDTH && Level.water[i - Level.WIDTH]) {
          scene.add(new late.Flow(i - Level.WIDTH))
        }
      }
    }
  }

  public pitCell(): number {
    return this.randomRespawnCell()
  }

  /** Queues an item for createItems to place somewhere on the floor. */
  public addItemToSpawn(item: Item | null): void {
    if (item !== null) {
      this.itemsToSpawn.push(item)
    }
  }

  /**
   * Upstream `itemToSpanAsPrize` — the typo is upstream's.
   *
   * A special room asks for one of the items this floor still owes the hero, so
   * that the quota is paid out of the room's treasure rather than on top of it.
   * The chance it hands one over grows with the queue; an empty queue returns
   * null and the room rolls its own prize.
   */
  public itemToSpanAsPrize(): Item | null {
    if (Random.Int(this.itemsToSpawn.length + 1) > 0) {
      const item = Random.element(this.itemsToSpawn)
      const index = this.itemsToSpawn.indexOf(item)
      if (index >= 0) {
        this.itemsToSpawn.splice(index, 1)
      }
      return item
    } else {
      return null
    }
  }

  /**
   * Puts an item on the floor, merging it into whatever is already there. Under
   * an item-denying challenge it turns to its worth in gold first, and a drop
   * onto an alchemy pot that is no seed lands beside it.
   */
  public drop(item: Item, cell: number): Heap {
    // Under a challenge, what it forbids turns to its worth in gold. The
    // classes come through `late`: they are items, and the items reach Level.
    if (Dungeon.isChallenged(Challenges.NO_FOOD) && item instanceof late.Food) {
      item = new late.Gold(item.price())
    } else if (Dungeon.isChallenged(Challenges.NO_ARMOR) && item instanceof late.Armor) {
      item = new late.Gold(item.price())
    } else if (Dungeon.isChallenged(Challenges.NO_HEALING) && item instanceof late.PotionOfHealing) {
      item = new late.Gold(item.price())
    } else if (Dungeon.isChallenged(Challenges.NO_HERBALISM) && item instanceof late.SeedPouch) {
      item = new late.Gold(item.price())
    } else if (
      Dungeon.isChallenged(Challenges.NO_SCROLLS) &&
      (item instanceof late.Scroll || item instanceof late.ScrollHolder)
    ) {
      // Scrolls of upgrade can still be found.
      if (!(item instanceof late.ScrollOfUpgrade)) {
        item = new late.Gold(item.price())
      }
    }

    // Nothing but a seed goes into an alchemy pot: anything else lands beside it.
    if (this.map[cell] === Terrain.ALCHEMY && !(item instanceof late.PlantSeed)) {
      let n: number
      do {
        n = cell + Level.NEIGHBOURS8[Random.Int(8)]
      } while (this.map[n] !== Terrain.EMPTY_SP)
      cell = n
    }

    let heap = this.heaps.get(cell)
    if (heap === null) {
      heap = new Heap()
      heap.pos = cell

      // Dungeon.level is null while Dungeon.newLevel builds this level, and the
      // static flag maps still describe the previous one.
      if (this.map[cell] === Terrain.CHASM || ((Dungeon.level as Level | null) !== null && Level.pit[cell])) {
        Dungeon.dropToChasm(item)
        GameScene.discard(heap)
      } else {
        this.heaps.put(cell, heap)
        GameScene.addHeap(heap)
      }
    } else if (heap.type === 'LOCKED_CHEST' || heap.type === 'CRYSTAL_CHEST') {
      let n: number
      do {
        n = cell + Level.NEIGHBOURS8[Random.Int(8)]
      } while (!Level.passable[n] && !Level.avoid[n])
      return this.drop(item, n)
    }

    heap.drop(item)

    if ((Dungeon.level as Level | null) !== null) {
      this.press(cell, null)
    }

    return heap
  }

  /**
   * Upstream calls the trap class directly; here the traps are reached through
   * `late`, so a trap only fires once its module has loaded (registry.ts).
   */
  private static trap(
    name:
      | 'AlarmTrap'
      | 'FireTrap'
      | 'GrippingTrap'
      | 'LightningTrap'
      | 'ParalyticTrap'
      | 'PoisonTrap'
      | 'SummoningTrap'
      | 'ToxicTrap',
    cell: number,
    ch: Char | null,
  ): void {
    const traps = optionalLate('Traps')
    if (traps === null) {
      skipped(`Level.press ${name} (levels/traps not loaded)`)
      return
    }
    traps[name].trigger(cell, ch)
  }

  /**
   * Something has stepped on `cell`, or something has landed on it: open a
   * door, flatten grass, spring a trap, sip from a well, brew in the pot.
   */
  public press(cell: number, ch: Char | null): void {
    // `ch` is null when nothing pressed the cell -- an item landing on it.
    // Upstream's `ch == Dungeon.hero` also matches when both are null, which
    // would send a hero who does not exist down the chasm; upstream never
    // presses a cell before the hero is built, and this port does.
    if (Level.pit[cell] && ch !== null && ch === (Dungeon.hero as Char | null)) {
      Chasm.heroFall(cell)
      return
    }

    let trap = false

    switch (this.map[cell]) {
      case Terrain.SECRET_TOXIC_TRAP:
        GLog.i(Level.TXT_HIDDEN_PLATE_CLICKS)
      // falls through
      case Terrain.TOXIC_TRAP:
        trap = true
        Level.trap('ToxicTrap', cell, ch)
        break

      case Terrain.SECRET_FIRE_TRAP:
        GLog.i(Level.TXT_HIDDEN_PLATE_CLICKS)
      // falls through
      case Terrain.FIRE_TRAP:
        trap = true
        Level.trap('FireTrap', cell, ch)
        break

      case Terrain.SECRET_PARALYTIC_TRAP:
        GLog.i(Level.TXT_HIDDEN_PLATE_CLICKS)
      // falls through
      case Terrain.PARALYTIC_TRAP:
        trap = true
        Level.trap('ParalyticTrap', cell, ch)
        break

      case Terrain.SECRET_POISON_TRAP:
        GLog.i(Level.TXT_HIDDEN_PLATE_CLICKS)
      // falls through
      case Terrain.POISON_TRAP:
        trap = true
        Level.trap('PoisonTrap', cell, ch)
        break

      case Terrain.SECRET_ALARM_TRAP:
        GLog.i(Level.TXT_HIDDEN_PLATE_CLICKS)
      // falls through
      case Terrain.ALARM_TRAP:
        trap = true
        Level.trap('AlarmTrap', cell, ch)
        break

      case Terrain.SECRET_LIGHTNING_TRAP:
        GLog.i(Level.TXT_HIDDEN_PLATE_CLICKS)
      // falls through
      case Terrain.LIGHTNING_TRAP:
        trap = true
        Level.trap('LightningTrap', cell, ch)
        break

      case Terrain.SECRET_GRIPPING_TRAP:
        GLog.i(Level.TXT_HIDDEN_PLATE_CLICKS)
      // falls through
      case Terrain.GRIPPING_TRAP:
        trap = true
        Level.trap('GrippingTrap', cell, ch)
        break

      case Terrain.SECRET_SUMMONING_TRAP:
        GLog.i(Level.TXT_HIDDEN_PLATE_CLICKS)
      // falls through
      case Terrain.SUMMONING_TRAP:
        trap = true
        Level.trap('SummoningTrap', cell, ch)
        break

      case Terrain.HIGH_GRASS:
        HighGrass.trample(this, cell, ch)
        break

      case Terrain.WELL:
        late.WellWater.affectCell(cell)
        break

      case Terrain.ALCHEMY:
        if (ch === null) {
          late.Alchemy.transmute(cell)
        }
        break

      case Terrain.DOOR:
        Door.enter(cell)
        break
    }

    if (trap) {
      Sample.INSTANCE.play(Assets.SND_TRAP)
      if (ch === (Dungeon.hero as Char | null)) {
        Dungeon.hero?.interrupt()
      }
      Level.set(cell, Terrain.INACTIVE_TRAP)
      GameScene.updateMapCell(cell)
    }

    this.plants.get(cell)?.activate(ch)
  }

  /**
   * A mob stepped on `cell`. Unlike the hero it does not set off hidden traps —
   * only ones already sprung — and it opens doors as it passes.
   */
  public mobPress(mob: Mob): void {
    const cell = mob.pos

    if (Level.pit[cell] && !mob.flying) {
      Chasm.mobFall(mob)
      return
    }

    let trap = true
    switch (this.map[cell]) {
      case Terrain.TOXIC_TRAP:
        Level.trap('ToxicTrap', cell, mob)
        break

      case Terrain.FIRE_TRAP:
        Level.trap('FireTrap', cell, mob)
        break

      case Terrain.PARALYTIC_TRAP:
        Level.trap('ParalyticTrap', cell, mob)
        break

      case Terrain.POISON_TRAP:
        Level.trap('PoisonTrap', cell, mob)
        break

      case Terrain.ALARM_TRAP:
        Level.trap('AlarmTrap', cell, mob)
        break

      case Terrain.LIGHTNING_TRAP:
        Level.trap('LightningTrap', cell, mob)
        break

      case Terrain.GRIPPING_TRAP:
        Level.trap('GrippingTrap', cell, mob)
        break

      case Terrain.SUMMONING_TRAP:
        Level.trap('SummoningTrap', cell, mob)
        break

      case Terrain.DOOR:
        Door.enter(cell)
      // falls through
      default:
        trap = false
    }

    if (trap) {
      if (Dungeon.visible[cell]) {
        Sample.INSTANCE.play(Assets.SND_TRAP)
      }
      Level.set(cell, Terrain.INACTIVE_TRAP)
      GameScene.updateMapCell(cell)
    }

    this.plants.get(cell)?.activate(mob)
  }

  public updateFieldOfView(c: Char): boolean[] {
    const { WIDTH, HEIGHT, LENGTH, fieldOfView } = Level

    const cx = c.pos % WIDTH
    const cy = idiv(c.pos, WIDTH)

    // Blind or shadowmelded, he sees only his own cell.
    const blindness = optionalLate('Blindness')
    const shadows = optionalLate('Shadows')
    const sighted =
      (blindness === null || c.buff(blindness) === null) &&
      (shadows === null || c.buff(shadows) === null) &&
      c.isAlive()
    if (sighted) {
      ShadowCaster.castShadow(cx, cy, fieldOfView, c.viewDistance)
    } else {
      fieldOfView.fill(false)
    }

    let sense = 1
    if (c.isAlive()) {
      const mindVision = optionalLate('MindVision')
      if (mindVision !== null) {
        for (const b of c.buffsOf(mindVision)) {
          sense = Math.max(b.distance, sense)
        }
      }
    }

    if ((sighted && sense > 1) || !sighted) {
      const ax = Math.max(0, cx - sense)
      const bx = Math.min(cx + sense, WIDTH - 1)
      const ay = Math.max(0, cy - sense)
      const by = Math.min(cy + sense, HEIGHT - 1)

      const len = bx - ax + 1
      let pos = ax + ay * WIDTH
      for (let y = ay; y <= by; y++, pos += WIDTH) {
        fieldOfView.fill(true, pos, pos + len)
      }

      for (let i = 0; i < LENGTH; i++) {
        fieldOfView[i] = fieldOfView[i] && Level.discoverable[i]
      }
    }

    if (c.isAlive()) {
      const reveal = (p: number): void => {
        fieldOfView[p] = true
        fieldOfView[p + 1] = true
        fieldOfView[p - 1] = true
        fieldOfView[p + WIDTH + 1] = true
        fieldOfView[p + WIDTH - 1] = true
        fieldOfView[p - WIDTH + 1] = true
        fieldOfView[p - WIDTH - 1] = true
        fieldOfView[p + WIDTH] = true
        fieldOfView[p - WIDTH] = true
      }

      const mindVisionKind = optionalLate('MindVision')
      if (mindVisionKind !== null && c.buff(mindVisionKind) !== null) {
        for (const mob of this.mobs) {
          reveal(mob.pos)
        }
      } else if (c === (Dungeon.hero as Char | null) && late.HeroClasses.has(c as Hero, 'senses')) {
        for (const mob of this.mobs) {
          if (Level.distance(c.pos, mob.pos) === 2) {
            reveal(mob.pos)
          }
        }
      }

      const awareness = optionalLate('Awareness')
      if (awareness !== null && c.buff(awareness) !== null) {
        for (const heap of this.heaps.values()) {
          reveal(heap.pos)
        }
      }
    }

    return fieldOfView
  }

  public static distance(a: number, b: number): number {
    const ax = a % Level.WIDTH
    const ay = idiv(a, Level.WIDTH)
    const bx = b % Level.WIDTH
    const by = idiv(b, Level.WIDTH)
    return Math.max(Math.abs(ax - bx), Math.abs(ay - by))
  }

  public static adjacent(a: number, b: number): boolean {
    const diff = Math.abs(a - b)
    return diff === 1 || diff === Level.WIDTH || diff === Level.WIDTH + 1 || diff === Level.WIDTH - 1
  }
}

bindLate('Level', Level)
