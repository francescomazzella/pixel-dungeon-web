/*
 * Pixel Dungeon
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

import { toInt } from '@/java/lang'
import { skipped } from '@/java/notPorted'
import { registerClass } from '@/java/registry'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Graph } from '@/watabou/utils/misc'
import { Random } from '@/watabou/utils/Random'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Actor } from '@/pixeldungeon/actors/Actor'
import { bindLate, late, optionalLate } from '@/pixeldungeon/late'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { Level } from './Level'
import { Patch } from './Patch'
import { RegularLevel } from './RegularLevel'
import type { Room } from './Room'
import { Terrain } from './Terrain'

/**
 * Depth 5: Goo's floor. The stairs down sit locked in the boss room's wall,
 * and the stairs up flood shut behind the hero once the fight starts.
 *
 * PARTIAL PORT: the rat king's hidden treasure room paints as an ordinary
 * room (its chests include a mimic, and the rat king is an npc), there are no
 * bones yet, and the dripping-sink visuals are not ported.
 */
export class SewerBossLevel extends RegularLevel {
  private stairs = 0

  constructor() {
    super()
    this.color1 = 0x48763c
    this.color2 = 0x59994a
  }

  public override tilesTex(): string {
    return Assets.TILES_SEWERS
  }

  public override waterTex(): string {
    return Assets.WATER_SEWERS
  }

  protected override build(): boolean {
    if (!this.initRooms()) {
      return false
    }

    let distance: number
    let retry = 0
    const minDistance = toInt(Math.sqrt(this.rooms.size))
    do {
      let innerRetry = 0
      do {
        if (innerRetry++ > 10) {
          return false
        }
        this.roomEntrance = Random.elementOf(this.rooms) as Room
      } while (this.roomEntrance.width() < 4 || this.roomEntrance.height() < 4)

      innerRetry = 0
      do {
        if (innerRetry++ > 10) {
          return false
        }
        this.roomExit = Random.elementOf(this.rooms) as Room
      } while (
        this.roomExit === this.roomEntrance ||
        this.roomExit.width() < 6 ||
        this.roomExit.height() < 6 ||
        this.roomExit.top === 0
      )

      Graph.buildDistanceMap(this.rooms, this.roomExit)
      distance = this.roomEntrance.getDistance()

      if (retry++ > 10) {
        return false
      }
    } while (distance < minDistance)

    this.roomEntrance.type = 'ENTRANCE'
    this.roomExit.type = 'BOSS_EXIT'

    Graph.buildDistanceMap(this.rooms, this.roomExit)
    let path = Graph.buildPath(this.roomEntrance, this.roomExit)
    if (path === null) {
      // Upstream dereferences the null; retrying generation is what it would want.
      return false
    }

    Graph.setPrice(path, this.roomEntrance.distance)

    Graph.buildDistanceMap(this.rooms, this.roomExit)
    path = Graph.buildPath(this.roomEntrance, this.roomExit)
    if (path === null) {
      return false
    }

    let room = this.roomEntrance
    for (const next of path) {
      room.connect(next)
      room = next
    }

    room = [...this.roomExit.connected.keys()][0]
    if (this.roomExit.top === room.bottom) {
      return false
    }

    for (const r of this.rooms) {
      if (r.type === 'NULL' && r.connected.size > 0) {
        r.type = 'TUNNEL'
      }
    }

    const candidates: Room[] = []
    for (const r of this.roomExit.neigbours) {
      if (
        !this.roomExit.connected.has(r) &&
        (this.roomExit.left === r.right || this.roomExit.right === r.left || this.roomExit.bottom === r.top)
      ) {
        candidates.push(r)
      }
    }
    if (candidates.length > 0) {
      const kingsRoom = Random.element(candidates)
      kingsRoom.connect(this.roomExit)
      kingsRoom.type = 'RAT_KING'
    }

    this.paint()

    this.paintWater()
    this.paintGrass()

    this.placeTraps()

    return true
  }

  protected water(): boolean[] {
    return Patch.generate(0.5, 5)
  }

  protected grass(): boolean[] {
    return Patch.generate(0.4, 4)
  }

  protected override decorate(): void {
    const map = this.map
    const WIDTH = Level.WIDTH

    const start = this.roomExit.top * WIDTH + this.roomExit.left + 1
    const end = start + this.roomExit.width() - 1
    for (let i = start; i < end; i++) {
      if (i !== this.exit) {
        map[i] = Terrain.WALL_DECO
        map[i + WIDTH] = Terrain.WATER
      } else {
        map[i + WIDTH] = Terrain.EMPTY
      }
    }

    while (true) {
      const pos = this.roomEntrance.random()
      if (pos !== this.entrance) {
        map[pos] = Terrain.SIGN
        break
      }
    }
  }

  protected override createMobs(): void {
    const mob = late.Bestiary.mob(Dungeon.depth)
    mob.pos = this.roomExit.random()
    this.mobs.add(mob)
  }

  public override respawner(): Actor | null {
    return null
  }

  protected override createItems(): void {
    // Goo's floor has no random drop cells, so the bones go in the entrance
    // room -- anywhere but the stairs themselves or the sign beside them.
    const Bones = optionalLate('Bones')
    const item = Bones === null ? null : Bones.get()
    if (item !== null) {
      let pos: number
      do {
        pos = (this.roomEntrance as Room).random()
      } while (pos === this.entrance || this.map[pos] === Terrain.SIGN)
      this.drop(item, pos).type = 'SKELETON'
    }
  }

  /** The stairs up flood, so there is no leaving until Goo is dead. */
  public seal(): void {
    if (this.entrance !== 0) {
      Level.set(this.entrance, Terrain.WATER_TILES)
      GameScene.updateMapCell(this.entrance)
      skipped('SewerBossLevel.seal GameScene.ripple')

      this.stairs = this.entrance
      this.entrance = 0
    }
  }

  public unseal(): void {
    if (this.stairs !== 0) {
      this.entrance = this.stairs
      this.stairs = 0

      Level.set(this.entrance, Terrain.ENTRANCE)
      GameScene.updateMapCell(this.entrance)
    }
  }

  private static readonly STAIRS = 'stairs'

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(SewerBossLevel.STAIRS, this.stairs)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    this.stairs = bundle.getInt(SewerBossLevel.STAIRS)
  }

  public override tileName(tile: number): string {
    switch (tile) {
      case Terrain.WATER:
        return 'Murky water'
      default:
        return super.tileName(tile)
    }
  }

  public override tileDesc(tile: number): string {
    switch (tile) {
      case Terrain.EMPTY_DECO:
        return 'Wet yellowish moss covers the floor.'
      default:
        return super.tileDesc(tile)
    }
  }
}

registerClass('com.watabou.pixeldungeon.levels.SewerBossLevel', SewerBossLevel)

// Dungeon.newLevel builds this through `late`; see late.ts.
bindLate('SewerBossLevel', SewerBossLevel)
