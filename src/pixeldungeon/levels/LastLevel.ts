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

import { registerClass } from '@/java/registry'
import { bindLate } from '@/pixeldungeon/late'
import { idiv } from '@/java/lang'
import type { Scene } from '@/watabou/noosa/Scene'
import { Random } from '@/watabou/utils/Random'
import { Assets } from '@/pixeldungeon/Assets'
import type { Actor } from '@/pixeldungeon/actors/Actor'
import { Amulet } from '@/pixeldungeon/items/Amulet'
import { HallsLevel } from './HallsLevel'
import { Level } from './Level'
import { Painter } from './painters/Painter'
import { Terrain } from './Terrain'
import { text } from '@/pixeldungeon/content/Strings'

const SIZE = 7

/**
 * Depth 26. A single lava-ringed chamber with the Amulet of Yendor on a
 * pedestal, two pillars beside it, and nothing else at all.
 */
export class LastLevel extends Level {
  constructor() {
    super()
    this.color1 = 0x801500
    this.color2 = 0xa68521
  }

  private pedestal = 0

  public override tilesTex(): string {
    return Assets.TILES_HALLS
  }

  public override waterTex(): string {
    return Assets.WATER_HALLS
  }

  protected override build(): boolean {
    this.map.fill(Terrain.WALL)

    // Lava around the outside, floor within, carpet in the middle.
    Painter.fill(this, 1, 1, SIZE, SIZE, Terrain.WATER)
    Painter.fill(this, 2, 2, SIZE - 2, SIZE - 2, Terrain.EMPTY)
    Painter.fill(this, idiv(SIZE, 2), idiv(SIZE, 2), 3, 3, Terrain.EMPTY_SP)

    this.entrance = SIZE * Level.WIDTH + idiv(SIZE, 2) + 1
    this.map[this.entrance] = Terrain.ENTRANCE

    this.exit = this.entrance - Level.WIDTH * SIZE
    this.map[this.exit] = Terrain.LOCKED_EXIT

    this.pedestal = (idiv(SIZE, 2) + 1) * (Level.WIDTH + 1)
    this.map[this.pedestal] = Terrain.PEDESTAL
    this.map[this.pedestal - 1] = Terrain.STATUE_SP
    this.map[this.pedestal + 1] = Terrain.STATUE_SP

    this.feeling = 'NONE'

    return true
  }

  protected override decorate(): void {
    for (let i = 0; i < Level.LENGTH; i++) {
      if (this.map[i] === Terrain.EMPTY && Random.Int(10) === 0) {
        this.map[i] = Terrain.EMPTY_DECO
      }
    }
  }

  /** Nothing lives here. Nothing needs to. */
  protected override createMobs(): void {}

  public override respawner(): Actor | null {
    return null
  }

  protected override createItems(): void {
    this.drop(new Amulet(), this.pedestal)
  }

  public override randomRespawnCell(): number {
    return -1
  }

  public override tileName(tile: number): string {
    switch (tile) {
      case Terrain.WATER:
        return text('levels.LastLevel.tileName.WATER')
      case Terrain.GRASS:
        return text('levels.LastLevel.tileName.GRASS')
      case Terrain.HIGH_GRASS:
        return text('levels.LastLevel.tileName.HIGH_GRASS')
      case Terrain.STATUE:
      case Terrain.STATUE_SP:
        return text('levels.LastLevel.tileName.STATUE_SP')
      default:
        return super.tileName(tile)
    }
  }

  public override tileDesc(tile: number): string {
    switch (tile) {
      case Terrain.WATER:
        return text('levels.LastLevel.tileDesc.WATER')
      case Terrain.STATUE:
      case Terrain.STATUE_SP:
        return text('levels.LastLevel.tileDesc.STATUE_SP')
      default:
        return super.tileDesc(tile)
    }
  }

  public override addVisuals(scene: Scene): void {
    HallsLevel.addStreams(this, scene)
  }
}

registerClass('com.watabou.pixeldungeon.levels.LastLevel', LastLevel)

bindLate('LastLevel', LastLevel)
