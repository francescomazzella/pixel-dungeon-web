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
import { Content } from '@/pixeldungeon/content/Content'
import { LEVELS } from '@/pixeldungeon/content/levels'
import { idiv } from '@/java/lang'
import { skipped } from '@/java/notPorted'
import { registerClass } from '@/java/registry'
import type { Bundlable, Bundle } from '@/watabou/utils/Bundle'
import type { GraphNode } from '@/watabou/utils/misc'
import { Point } from '@/watabou/utils/Point'
import { Random } from '@/watabou/utils/Random'
import { Rect } from '@/watabou/utils/Rect'
import { Level } from './Level'
import { bindLate } from '@/pixeldungeon/late'
import { BlacksmithPainter } from './painters/BlacksmithPainter'
import { BossExitPainter } from './painters/BossExitPainter'
import { CryptPainter } from './painters/CryptPainter'
import { EntrancePainter } from './painters/EntrancePainter'
import { ExitPainter } from './painters/ExitPainter'
import { AltarPainter } from './painters/AltarPainter'
import { ArmoryPainter } from './painters/ArmoryPainter'
import { GardenPainter } from './painters/GardenPainter'
import { LaboratoryPainter } from './painters/LaboratoryPainter'
import { LibraryPainter } from './painters/LibraryPainter'
import { MagicWellPainter } from './painters/MagicWellPainter'
import { PassagePainter } from './painters/PassagePainter'
import { PitPainter } from './painters/PitPainter'
import { RatKingPainter } from './painters/RatKingPainter'
import { PoolPainter } from './painters/PoolPainter'
import { ShopPainter } from './painters/ShopPainter'
import { StandardPainter } from './painters/StandardPainter'
import { StatuePainter } from './painters/StatuePainter'
import { StoragePainter } from './painters/StoragePainter'
import { TrapsPainter } from './painters/TrapsPainter'
import { TreasuryPainter } from './painters/TreasuryPainter'
import { TunnelPainter } from './painters/TunnelPainter'
import { VaultPainter } from './painters/VaultPainter'
import { WeakFloorPainter } from './painters/WeakFloorPainter'

/** Upstream `Room.Type`, in declaration order — the order `valueOf` round-trips through. */
export const ROOM_TYPES = [
  'NULL',
  'STANDARD',
  'ENTRANCE',
  'EXIT',
  'BOSS_EXIT',
  'TUNNEL',
  'PASSAGE',
  'SHOP',
  'BLACKSMITH',
  'TREASURY',
  'ARMORY',
  'LIBRARY',
  'LABORATORY',
  'VAULT',
  'TRAPS',
  'STORAGE',
  'MAGIC_WELL',
  'GARDEN',
  'CRYPT',
  'STATUE',
  'POOL',
  'RAT_KING',
  'WEAK_FLOOR',
  'PIT',
  'ALTAR',
] as const

/**
 * Upstream's room types, and a code mod's (`mymod:Shrine`), which
 * Room.addType names. Web addition (PORTING.md, "Content as data").
 */
export type RoomType = (typeof ROOM_TYPES)[number] | `${string}:${string}`

export type PaintFn = (level: Level, room: Room) => void

/**
 * Upstream binds each Type to its painter by reflection
 * (`painter.getMethod( "paint", ... )`). Here the binding is an explicit table.
 *
 * Every type has its painter. The fallback below -- a missing painter paints
 * as STANDARD, with a warning -- stays as a guard: special rooms appear on
 * almost every level, so a throw there would fail nearly every generation.
 */
const PAINTERS: Partial<Record<(typeof ROOM_TYPES)[number], PaintFn>> = {
  STANDARD: StandardPainter.paint,
  ENTRANCE: EntrancePainter.paint,
  EXIT: ExitPainter.paint,
  TUNNEL: TunnelPainter.paint,
  PASSAGE: PassagePainter.paint,
  BOSS_EXIT: BossExitPainter.paint,

  WEAK_FLOOR: WeakFloorPainter.paint,
  PIT: PitPainter.paint,
  CRYPT: CryptPainter.paint,
  POOL: PoolPainter.paint,
  LIBRARY: LibraryPainter.paint,
  TREASURY: TreasuryPainter.paint,
  TRAPS: TrapsPainter.paint,
  STORAGE: StoragePainter.paint,
  STATUE: StatuePainter.paint,
  VAULT: VaultPainter.paint,
  BLACKSMITH: BlacksmithPainter.paint,
  SHOP: ShopPainter.paint,
  MAGIC_WELL: MagicWellPainter.paint,
  LABORATORY: LaboratoryPainter.paint,
  ARMORY: ArmoryPainter.paint,
  GARDEN: GardenPainter.paint,
  ALTAR: AltarPainter.paint,
  RAT_KING: RatKingPainter.paint,
}

/** Upstream `Room.Door.Type`, ordered: `set` only ever upgrades along this order. */
export const DOOR_TYPES = ['EMPTY', 'TUNNEL', 'REGULAR', 'UNLOCKED', 'HIDDEN', 'BARRICADE', 'LOCKED'] as const

export type DoorType = (typeof DOOR_TYPES)[number]

/** Upstream `Room.Door`. */
export class Door extends Point {
  public type: DoorType = 'EMPTY'

  constructor(x: number, y: number) {
    super(x, y)
  }

  /**
   * Upstream `set( Type )` — renamed because it would collide with the
   * inherited `Point.set( x, y )`. Only raises the type, never lowers it: a
   * doorway two rooms share takes the stronger of their requirements.
   */
  public setType(type: DoorType): void {
    if (DOOR_TYPES.indexOf(type) > DOOR_TYPES.indexOf(this.type)) {
      this.type = type
    }
  }
}

/**
 * A rectangle of the level, as produced by RegularLevel's recursive split.
 *
 * Coordinates are inclusive: `left`/`right`/`top`/`bottom` are the wall cells,
 * so the floor is the interior.
 */
export class Room extends Rect implements GraphNode, Bundlable {
  public neigbours = new Set<Room>()
  /** A door is null until RegularLevel.placeDoors positions it. */
  public connected = new Map<Room, Door | null>()

  public distance = 0
  public price = 1

  /**
   * The special rooms a level may roll, least lately used first. A new run
   * (Dungeon.init) sets them from the content (content/levels.ts) and
   * shuffles them; `useType` sends a used one to the back.
   */
  public static SPECIALS: RoomType[] = [...(Content.levels().specials as RoomType[])]

  /** Code mods' room types, by name (`mymod:Shrine`). */
  private static readonly added = new Map<string, PaintFn>()

  /**
   * Web addition (PORTING.md, "Content as data"): a code mod's room type,
   * painted by `paint`. Naming it in the content's specials lets levels
   * roll it.
   */
  public static addType(name: `${string}:${string}`, paint: PaintFn): void {
    Room.added.set(name, paint)
  }

  /** Whether `type` is a room type, upstream's or a mod's. */
  public static isType(type: string): type is RoomType {
    return (ROOM_TYPES as readonly string[]).includes(type) || Room.added.has(type)
  }

  /**
   * Whether `type` may be listed among the specials: upstream's own, or a
   * mod's. The rest -- entrances, tunnels, shops, pits -- are placed by the
   * level, not rolled.
   */
  public static canBeSpecial(type: string): boolean {
    return LEVELS.specials.includes(type) || Room.added.has(type)
  }

  public type: RoomType = 'NULL'

  /** Upstream `Type.paint( level, room )`. */
  public static paint(type: RoomType, level: Level, room: Room): void {
    const painter = Room.added.get(type) ?? PAINTERS[type as (typeof ROOM_TYPES)[number]]
    if (painter !== undefined) {
      painter(level, room)
    } else {
      skipped(`Room painter for ${type} (painted as STANDARD)`)
      StandardPainter.paint(level, room)
    }
  }

  /** A random interior cell, `m` cells in from the walls. */
  public random(m = 0): number {
    const x = Random.IntBetween(this.left + 1 + m, this.right - m)
    const y = Random.IntBetween(this.top + 1 + m, this.bottom - m)
    return x + y * Level.WIDTH
  }

  public addNeigbour(other: Room): void {
    const i = this.intersect(other)
    if ((i.width() === 0 && i.height() >= 3) || (i.height() === 0 && i.width() >= 3)) {
      this.neigbours.add(other)
      other.neigbours.add(this)
    }
  }

  public connect(room: Room): void {
    if (!this.connected.has(room)) {
      this.connected.set(room, null)
      room.connected.set(this, null)
    }
  }

  /**
   * The room's first connection — the door a special room locks or barricades.
   *
   * Upstream reads it straight off the iterator, which throws on a room with no
   * connections; so does this. RegularLevel only ever makes a connected room
   * special, so a painter asking for it always has one.
   */
  public entrance(): Door {
    const door = this.connected.values().next().value
    if (door === undefined || door === null) {
      throw new Error('Room.entrance: the room has no door yet — placeDoors has not run')
    }
    return door
  }

  /** The placed doors. Every value is non-null once RegularLevel.placeDoors has run. */
  public doors(): Door[] {
    const doors: Door[] = []
    for (const door of this.connected.values()) {
      if (door === null) {
        throw new Error('Room.doors: a connection has no door yet — placeDoors has not run')
      }
      doors.push(door)
    }
    return doors
  }

  /**
   * Upstream `inside( int p )` — renamed because it would collide with the
   * inherited `Rect.inside( Point )`. Strictly inside the walls.
   */
  public insideCell(p: number): boolean {
    const x = p % Level.WIDTH
    const y = idiv(p, Level.WIDTH)
    return x > this.left && y > this.top && x < this.right && y < this.bottom
  }

  public center(): Point {
    return new Point(
      idiv(this.left + this.right, 2) + (((this.right - this.left) & 1) === 1 ? Random.Int(2) : 0),
      idiv(this.top + this.bottom, 2) + (((this.bottom - this.top) & 1) === 1 ? Random.Int(2) : 0),
    )
  }

  // **** Graph.Node interface ****

  public getDistance(): number {
    return this.distance
  }

  public setDistance(value: number): void {
    this.distance = value
  }

  public getPrice(): number {
    return this.price
  }

  public setPrice(value: number): void {
    this.price = value
  }

  public edges(): Iterable<Room> {
    return this.neigbours
  }

  // FIXME: use proper string constants

  public storeInBundle(bundle: Bundle): void {
    bundle.put('left', this.left)
    bundle.put('top', this.top)
    bundle.put('right', this.right)
    bundle.put('bottom', this.bottom)
    bundle.put('type', this.type)
  }

  public restoreFromBundle(bundle: Bundle): void {
    this.left = bundle.getInt('left')
    this.top = bundle.getInt('top')
    this.right = bundle.getInt('right')
    this.bottom = bundle.getInt('bottom')
    const type = bundle.getString('type')
    this.type = Room.isType(type) ? type : bundle.getEnum('type', ROOM_TYPES)
  }

  public static shuffleTypes(): void {
    const specials = Room.SPECIALS
    const size = specials.length
    for (let i = 0; i < size - 1; i++) {
      const j = Random.IntBetween(i, size)
      if (j !== i) {
        const t = specials[i]
        specials[i] = specials[j]
        specials[j] = t
      }
    }
  }

  /** Moves a just-used special type to the back, so the next level favours others. */
  public static useType(type: RoomType): void {
    const index = Room.SPECIALS.indexOf(type)
    if (index !== -1) {
      Room.SPECIALS.splice(index, 1)
      Room.SPECIALS.push(type)
    }
  }

  private static readonly ROOMS = 'rooms'

  public static restoreRoomsFromBundle(bundle: Bundle): void {
    if (bundle.contains(Room.ROOMS)) {
      Room.SPECIALS.length = 0
      for (const type of bundle.getStringArray(Room.ROOMS) ?? []) {
        if (Room.isType(type)) {
          Room.SPECIALS.push(type)
        }
      }
      // Web addition (PORTING.md, "Content as data"): the saved order, kept
      // to what the content lists now, and what it lists that the save did
      // not (a mod installed since) at the back. Without mods, a no-op.
      const listed = Content.levels().specials as readonly RoomType[]
      const kept = Room.SPECIALS.filter((type) => listed.includes(type))
      Room.SPECIALS.length = 0
      Room.SPECIALS.push(...kept, ...listed.filter((type) => !kept.includes(type)))
    } else {
      Room.shuffleTypes()
    }
  }

  public static storeRoomsInBundle(bundle: Bundle): void {
    bundle.put(Room.ROOMS, [...Room.SPECIALS])
  }
}

registerClass('com.watabou.pixeldungeon.levels.Room', Room)

// Dungeon reaches Room through `late`; see late.ts.
bindLate('Room', Room)
