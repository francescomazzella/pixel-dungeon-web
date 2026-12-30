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
import { gl } from '@/watabou/gl/context'
import type { Scene } from '@/watabou/noosa/Scene'
import { Game } from '@/watabou/noosa/Game'
import { Group } from '@/watabou/noosa/Group'
import { Shrinking } from '@/watabou/noosa/particles/PixelParticle'
import { Random } from '@/watabou/utils/Random'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { DungeonTilemap } from '@/pixeldungeon/DungeonTilemap'
import { Torch } from '@/pixeldungeon/items/Torch'
import { Level } from './Level'
import { Patch } from './Patch'
import { RegularLevel } from './RegularLevel'
import { Terrain } from './Terrain'
import { text } from '@/pixeldungeon/content/Strings'

/**
 * Depths 22-24. The demon halls: cold lava, embermoss, pillars of skulls, and
 * almost no light -- the view shrinks by one cell per floor, which is why
 * every level here hands the hero a torch on arrival.
 */
export class HallsLevel extends RegularLevel {
  constructor() {
    super()

    this.minRoomSize = 6
    // 3 at depth 22, down to 1 by depth 24.
    this.viewDistance = Math.max(25 - Dungeon.depth, 1)

    this.color1 = 0x801500
    this.color2 = 0xa68521
  }

  public override create(): void {
    this.addItemToSpawn(new Torch())
    super.create()
  }

  public override tilesTex(): string {
    return Assets.TILES_HALLS
  }

  public override waterTex(): string {
    return Assets.WATER_HALLS
  }

  protected water(): boolean[] {
    return Patch.generate(this.feeling === 'WATER' ? 0.55 : 0.4, 6)
  }

  protected grass(): boolean[] {
    return Patch.generate(this.feeling === 'GRASS' ? 0.55 : 0.3, 3)
  }

  protected override decorate(): void {
    for (let i = Level.WIDTH + 1; i < Level.LENGTH - Level.WIDTH - 1; i++) {
      if (this.map[i] === Terrain.EMPTY) {
        // The more open a cell is, the likelier it is scorched.
        let count = 0
        for (const ofs of Level.NEIGHBOURS8) {
          if ((Terrain.flags[this.map[i + ofs]] & Terrain.PASSABLE) > 0) {
            count++
          }
        }
        if (Random.Int(80) < count) {
          this.map[i] = Terrain.EMPTY_DECO
        }
      } else if (
        this.map[i] === Terrain.WALL &&
        this.map[i - 1] !== Terrain.WALL_DECO &&
        this.map[i - Level.WIDTH] !== Terrain.WALL_DECO &&
        Random.Int(20) === 0
      ) {
        this.map[i] = Terrain.WALL_DECO
      }
    }

    for (;;) {
      const pos = this.roomEntrance?.random() ?? this.entrance
      if (pos !== this.entrance) {
        this.map[pos] = Terrain.SIGN
        break
      }
    }
  }

  public override tileName(tile: number): string {
    switch (tile) {
      case Terrain.WATER:
        return text('levels.HallsLevel.tileName.WATER')
      case Terrain.GRASS:
        return text('levels.HallsLevel.tileName.GRASS')
      case Terrain.HIGH_GRASS:
        return text('levels.HallsLevel.tileName.HIGH_GRASS')
      case Terrain.STATUE:
      case Terrain.STATUE_SP:
        return text('levels.HallsLevel.tileName.STATUE_SP')
      default:
        return super.tileName(tile)
    }
  }

  public override tileDesc(tile: number): string {
    switch (tile) {
      case Terrain.WATER:
        return text('levels.HallsLevel.tileDesc.WATER')
      case Terrain.STATUE:
      case Terrain.STATUE_SP:
        return text('levels.HallsLevel.tileDesc.STATUE_SP')
      case Terrain.BOOKSHELF:
        return text('levels.HallsLevel.tileDesc.BOOKSHELF')
      default:
        return super.tileDesc(tile)
    }
  }

  public override addVisuals(scene: Scene): void {
    super.addVisuals(scene)
    HallsLevel.addStreams(this, scene)
  }

  /** Upstream's `addVisuals( Level, Scene )`; the boss level borrows it. */
  public static addStreams(level: Level, scene: Scene): void {
    for (let i = 0; i < Level.LENGTH; i++) {
      // Upstream tests the raw id 63 rather than a Terrain constant.
      if (level.map[i] === 63) {
        scene.add(new Stream(i))
      }
    }
  }
}

/** A vent in the floor, breathing fire. Drawn additively, like every flame. */
class Stream extends Group {
  private cell: number
  private delay: number

  constructor(pos: number) {
    super()

    this.cell = pos
    this.delay = Random.FloatMax(2)
  }

  public override update(): void {
    this.visible = Dungeon.visible[this.cell]
    if (!this.visible) {
      return
    }

    super.update()

    this.delay -= Game.elapsed
    if (this.delay <= 0) {
      this.delay = Random.FloatMax(2)

      const p = DungeonTilemap.tileToWorld(this.cell)
      ;(this.recycle(FireParticle) as FireParticle).resetAt(
        p.x + Random.FloatMax(DungeonTilemap.SIZE),
        p.y + Random.FloatMax(DungeonTilemap.SIZE),
      )
    }
  }

  public override draw(): void {
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE)
    super.draw()
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
  }
}

/** One tongue of flame, rising then falling back. */
export class FireParticle extends Shrinking {
  constructor() {
    super()

    this.setColor(0xee7722)
    this.lifespan = 1
    this.acc.set(0, +80)
  }

  /** Upstream's `reset( x, y )`; PixelParticle already has a wider one. */
  public resetAt(x: number, y: number): void {
    this.revive()

    this.x = x
    this.y = y
    this.left = this.lifespan

    this.speed.set(0, -40)
    this.size(4)
  }

  public override update(): void {
    super.update()

    const p = this.left / this.lifespan
    // Fades in over the first fifth and is solid for the rest.
    this.am = p > 0.8 ? (1 - p) * 5 : 1
  }
}

registerClass('com.watabou.pixeldungeon.levels.HallsLevel', HallsLevel)

bindLate('HallsLevel', HallsLevel)
