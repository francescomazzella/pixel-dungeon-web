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

import { late } from '@/pixeldungeon/late'
import { registerClass } from '@/java/registry'
import { toInt } from '@/java/lang'
import type { Scene } from '@/watabou/noosa/Scene'
import { Graph } from '@/watabou/utils/misc'
import { Random } from '@/watabou/utils/Random'
import { Assets } from '@/pixeldungeon/Assets'
import type { Actor } from '@/pixeldungeon/actors/Actor'
import { bindLate, optionalLate } from '@/pixeldungeon/late'
import { CityLevel } from './CityLevel'
import { Level } from './Level'
import { Patch } from './Patch'
import { RegularLevel } from './RegularLevel'
import { Room } from './Room'
import { Terrain } from './Terrain'

/**
 * Depth 21. The last outpost before the halls: one large room is given over to
 * a shop, and nothing lives here.
 *
 * PARTIAL PORT — the shop stocks itself through the Imp quest, which is not
 * ported, so the room is laid out but left as an ordinary one.
 */
export class LastShopLevel extends RegularLevel {
  constructor() {
    super()
    this.color1 = 0x4b6636
    this.color2 = 0xf2f2f2
  }

  public override tilesTex(): string {
    return Assets.TILES_CITY
  }

  public override waterTex(): string {
    return Assets.WATER_CITY
  }

  protected water(): boolean[] {
    return Patch.generate(0.35, 4)
  }

  protected grass(): boolean[] {
    return Patch.generate(0.3, 3)
  }

  protected override build(): boolean {
    if (!this.initRooms()) {
      return false
    }

    let distance: number
    let retry = 0
    const minDistance = toInt(Math.sqrt(this.rooms.size))

    do {
      // The entrance needs room to stand in; the exit needs rather more.
      let innerRetry = 0
      do {
        if (innerRetry++ > 10) {
          return false
        }
        this.roomEntrance = Random.element([...this.rooms]) as Room
      } while (this.roomEntrance.width() < 4 || this.roomEntrance.height() < 4)

      innerRetry = 0
      do {
        if (innerRetry++ > 10) {
          return false
        }
        this.roomExit = Random.element([...this.rooms]) as Room
      } while (
        this.roomExit === this.roomEntrance ||
        this.roomExit.width() < 6 ||
        this.roomExit.height() < 6 ||
        this.roomExit.top === 0
      )

      Graph.buildDistanceMap(this.rooms, this.roomExit)
      distance = Graph.buildPath(this.roomEntrance, this.roomExit)?.length ?? 0

      if (retry++ > 10) {
        return false
      }
    } while (distance < minDistance)

    this.roomEntrance.type = 'ENTRANCE'
    this.roomExit.type = 'EXIT'

    Graph.buildDistanceMap(this.rooms, this.roomExit)
    let path = Graph.buildPath(this.roomEntrance, this.roomExit)
    if (path === null) {
      return false
    }
    Graph.setPrice(path, this.roomEntrance.distance)

    Graph.buildDistanceMap(this.rooms, this.roomExit)
    path = Graph.buildPath(this.roomEntrance, this.roomExit)
    if (path === null) {
      return false
    }

    let room: Room = this.roomEntrance
    for (const next of path) {
      room.connect(next)
      room = next
    }

    // The largest room off the path becomes the shop.
    let roomShop: Room | null = null
    let shopSquare = 0
    for (const r of this.rooms) {
      if (r.type === 'NULL' && r.connected.size > 0) {
        r.type = 'PASSAGE'
        if (r.square() > shopSquare) {
          roomShop = r
          shopSquare = r.square()
        }
      }
    }

    if (roomShop === null || shopSquare < 30) {
      return false
    }

    // A shop once the imp's quest is done, and an ordinary room otherwise.
    roomShop.type = late.Imp.Quest.isCompleted() ? 'SHOP' : 'STANDARD'

    this.paint()
    this.paintWater()
    this.paintGrass()

    return true
  }

  protected override decorate(): void {
    for (let i = 0; i < Level.LENGTH; i++) {
      if (this.map[i] === Terrain.EMPTY && Random.Int(10) === 0) {
        this.map[i] = Terrain.EMPTY_DECO
      } else if (this.map[i] === Terrain.WALL && Random.Int(8) === 0) {
        this.map[i] = Terrain.WALL_DECO
      } else if (this.map[i] === Terrain.SECRET_DOOR) {
        // Nothing is hidden here: every secret door is plainly a door.
        this.map[i] = Terrain.DOOR
      }
    }

    // The entrance room is signed only once the shop is open.
    if (late.Imp.Quest.isCompleted()) {
      for (;;) {
        const pos = this.roomEntrance.random()
        if (pos !== this.entrance) {
          this.map[pos] = Terrain.SIGN
          break
        }
      }
    }
  }

  /** Nothing lives on the shop floor. */
  protected override createMobs(): void {}

  public override respawner(): Actor | null {
    return null
  }

  protected override createItems(): void {
    const Bones = optionalLate('Bones')
    const item = Bones === null ? null : Bones.get()
    if (item !== null) {
      let pos: number
      do {
        pos = this.roomEntrance?.random() ?? this.entrance
      } while (pos === this.entrance || this.map[pos] === Terrain.SIGN)
      this.drop(item, pos).type = 'SKELETON'
    }
  }

  public override randomRespawnCell(): number {
    return -1
  }

  public override tileName(tile: number): string {
    switch (tile) {
      case Terrain.WATER:
        return 'Suspiciously colored water'
      case Terrain.HIGH_GRASS:
        return 'High blooming flowers'
      default:
        return super.tileName(tile)
    }
  }

  public override tileDesc(tile: number): string {
    switch (tile) {
      case Terrain.ENTRANCE:
        return 'A ramp leads up to the upper depth.'
      case Terrain.EXIT:
        return 'A ramp leads down to the Inferno.'
      case Terrain.WALL_DECO:
      case Terrain.EMPTY_DECO:
        return 'Several tiles are missing here.'
      case Terrain.EMPTY_SP:
        return 'Thick carpet covers the floor.'
      case Terrain.STATUE:
      case Terrain.STATUE_SP:
        return 'The statue depicts some dwarf standing in a heroic stance.'
      case Terrain.BOOKSHELF:
        return 'The rows of books on different disciplines fill the bookshelf.'
      default:
        return super.tileDesc(tile)
    }
  }

  public override addVisuals(scene: Scene): void {
    super.addVisuals(scene)
    CityLevel.addSmoke(this, scene)
  }
}

registerClass('com.watabou.pixeldungeon.levels.LastShopLevel', LastShopLevel)

bindLate('LastShopLevel', LastShopLevel)
