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
 * Tile types and their behaviour flags.
 *
 * `map[cell]` holds one of these ints; `flags[terrain]` says what it does. The
 * level derives its `passable`/`losBlocking`/`flamable` boolean grids from this
 * table, so a tile's behaviour is defined here and nowhere else.
 *
 * The numbering is not contiguous — it indexes the tileset image, so the gaps
 * are the tiles the sheet uses for wall decoration and water animation.
 */
export class Terrain {
  private constructor() {}

  public static readonly CHASM = 0
  public static readonly EMPTY = 1
  public static readonly GRASS = 2
  public static readonly EMPTY_WELL = 3
  public static readonly WALL = 4
  public static readonly DOOR = 5
  public static readonly OPEN_DOOR = 6
  public static readonly ENTRANCE = 7
  public static readonly EXIT = 8
  public static readonly EMBERS = 9
  public static readonly LOCKED_DOOR = 10
  public static readonly PEDESTAL = 11
  public static readonly WALL_DECO = 12
  public static readonly BARRICADE = 13
  public static readonly EMPTY_SP = 14
  public static readonly HIGH_GRASS = 15
  public static readonly EMPTY_DECO = 24
  public static readonly LOCKED_EXIT = 25
  public static readonly UNLOCKED_EXIT = 26
  public static readonly SIGN = 29
  public static readonly WELL = 34
  public static readonly STATUE = 35
  public static readonly STATUE_SP = 36
  public static readonly BOOKSHELF = 41
  public static readonly ALCHEMY = 42
  public static readonly CHASM_FLOOR = 43
  public static readonly CHASM_FLOOR_SP = 44
  public static readonly CHASM_WALL = 45
  public static readonly CHASM_WATER = 46

  public static readonly SECRET_DOOR = 16
  public static readonly TOXIC_TRAP = 17
  public static readonly SECRET_TOXIC_TRAP = 18
  public static readonly FIRE_TRAP = 19
  public static readonly SECRET_FIRE_TRAP = 20
  public static readonly PARALYTIC_TRAP = 21
  public static readonly SECRET_PARALYTIC_TRAP = 22
  public static readonly INACTIVE_TRAP = 23
  public static readonly POISON_TRAP = 27
  public static readonly SECRET_POISON_TRAP = 28
  public static readonly ALARM_TRAP = 30
  public static readonly SECRET_ALARM_TRAP = 31
  public static readonly LIGHTNING_TRAP = 32
  public static readonly SECRET_LIGHTNING_TRAP = 33
  public static readonly GRIPPING_TRAP = 37
  public static readonly SECRET_GRIPPING_TRAP = 38
  public static readonly SUMMONING_TRAP = 39
  public static readonly SECRET_SUMMONING_TRAP = 40

  public static readonly WATER_TILES = 48
  public static readonly WATER = 63

  public static readonly PASSABLE = 0x01
  public static readonly LOS_BLOCKING = 0x02
  public static readonly FLAMABLE = 0x04
  public static readonly SECRET = 0x08
  public static readonly SOLID = 0x10
  public static readonly AVOID = 0x20
  public static readonly LIQUID = 0x40
  public static readonly PIT = 0x80

  public static readonly UNSTITCHABLE = 0x100

  public static readonly flags: number[] = Terrain.buildFlags()

  /**
   * Upstream's `static {}` initialiser. Order matters — several entries are
   * defined by copying an earlier one (`flags[WALL_DECO] = flags[WALL]`), so
   * this keeps the original sequence exactly.
   */
  private static buildFlags(): number[] {
    const T = Terrain
    const flags = new Array<number>(256).fill(0)

    flags[T.CHASM] = T.AVOID | T.PIT | T.UNSTITCHABLE
    flags[T.EMPTY] = T.PASSABLE
    flags[T.GRASS] = T.PASSABLE | T.FLAMABLE
    flags[T.EMPTY_WELL] = T.PASSABLE
    flags[T.WATER] = T.PASSABLE | T.LIQUID | T.UNSTITCHABLE
    flags[T.WALL] = T.LOS_BLOCKING | T.SOLID | T.UNSTITCHABLE
    flags[T.DOOR] = T.PASSABLE | T.LOS_BLOCKING | T.FLAMABLE | T.SOLID | T.UNSTITCHABLE
    flags[T.OPEN_DOOR] = T.PASSABLE | T.FLAMABLE | T.UNSTITCHABLE
    flags[T.ENTRANCE] = T.PASSABLE /* | SOLID */
    flags[T.EXIT] = T.PASSABLE
    flags[T.EMBERS] = T.PASSABLE
    flags[T.LOCKED_DOOR] = T.LOS_BLOCKING | T.SOLID | T.UNSTITCHABLE
    flags[T.PEDESTAL] = T.PASSABLE | T.UNSTITCHABLE
    flags[T.WALL_DECO] = flags[T.WALL]
    flags[T.BARRICADE] = T.FLAMABLE | T.SOLID | T.LOS_BLOCKING
    flags[T.EMPTY_SP] = flags[T.EMPTY] | T.UNSTITCHABLE
    flags[T.HIGH_GRASS] = T.PASSABLE | T.LOS_BLOCKING | T.FLAMABLE
    flags[T.EMPTY_DECO] = flags[T.EMPTY]
    flags[T.LOCKED_EXIT] = T.SOLID
    flags[T.UNLOCKED_EXIT] = T.PASSABLE
    flags[T.SIGN] = T.PASSABLE | T.FLAMABLE
    flags[T.WELL] = T.AVOID
    flags[T.STATUE] = T.SOLID
    flags[T.STATUE_SP] = flags[T.STATUE] | T.UNSTITCHABLE
    flags[T.BOOKSHELF] = flags[T.BARRICADE] | T.UNSTITCHABLE
    flags[T.ALCHEMY] = T.PASSABLE

    flags[T.CHASM_WALL] = flags[T.CHASM]
    flags[T.CHASM_FLOOR] = flags[T.CHASM]
    flags[T.CHASM_FLOOR_SP] = flags[T.CHASM]
    flags[T.CHASM_WATER] = flags[T.CHASM]

    flags[T.SECRET_DOOR] = flags[T.WALL] | T.SECRET | T.UNSTITCHABLE
    flags[T.TOXIC_TRAP] = T.AVOID
    flags[T.SECRET_TOXIC_TRAP] = flags[T.EMPTY] | T.SECRET
    flags[T.FIRE_TRAP] = T.AVOID
    flags[T.SECRET_FIRE_TRAP] = flags[T.EMPTY] | T.SECRET
    flags[T.PARALYTIC_TRAP] = T.AVOID
    flags[T.SECRET_PARALYTIC_TRAP] = flags[T.EMPTY] | T.SECRET
    flags[T.POISON_TRAP] = T.AVOID
    flags[T.SECRET_POISON_TRAP] = flags[T.EMPTY] | T.SECRET
    flags[T.ALARM_TRAP] = T.AVOID
    flags[T.SECRET_ALARM_TRAP] = flags[T.EMPTY] | T.SECRET
    flags[T.LIGHTNING_TRAP] = T.AVOID
    flags[T.SECRET_LIGHTNING_TRAP] = flags[T.EMPTY] | T.SECRET
    flags[T.GRIPPING_TRAP] = T.AVOID
    flags[T.SECRET_GRIPPING_TRAP] = flags[T.EMPTY] | T.SECRET
    flags[T.SUMMONING_TRAP] = T.AVOID
    flags[T.SECRET_SUMMONING_TRAP] = flags[T.EMPTY] | T.SECRET
    flags[T.INACTIVE_TRAP] = flags[T.EMPTY]

    for (let i = T.WATER_TILES; i < T.WATER_TILES + 16; i++) {
      flags[i] = flags[T.WATER]
    }

    return flags
  }

  /** Reveals a secret tile, mapping it to its visible counterpart. */
  public static discover(terr: number): number {
    switch (terr) {
      case Terrain.SECRET_DOOR:
        return Terrain.DOOR
      case Terrain.SECRET_FIRE_TRAP:
        return Terrain.FIRE_TRAP
      case Terrain.SECRET_PARALYTIC_TRAP:
        return Terrain.PARALYTIC_TRAP
      case Terrain.SECRET_TOXIC_TRAP:
        return Terrain.TOXIC_TRAP
      case Terrain.SECRET_POISON_TRAP:
        return Terrain.POISON_TRAP
      case Terrain.SECRET_ALARM_TRAP:
        return Terrain.ALARM_TRAP
      case Terrain.SECRET_LIGHTNING_TRAP:
        return Terrain.LIGHTNING_TRAP
      case Terrain.SECRET_GRIPPING_TRAP:
        return Terrain.GRIPPING_TRAP
      case Terrain.SECRET_SUMMONING_TRAP:
        return Terrain.SUMMONING_TRAP
      default:
        return terr
    }
  }
}
