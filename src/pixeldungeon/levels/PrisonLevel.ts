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
import { Emitter } from '@/watabou/noosa/particles/Emitter'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { DungeonTilemap } from '@/pixeldungeon/DungeonTilemap'
import { Halo } from '@/pixeldungeon/effects/Halo'
import { FlameParticle } from '@/pixeldungeon/effects/particles/FlameParticle'
import { skipped } from '@/java/notPorted'
import { registerClass } from '@/java/registry'
import { bindLate } from '@/pixeldungeon/late'
import { Random } from '@/watabou/utils/Random'
import { Assets } from '@/pixeldungeon/Assets'
import { Level } from './Level'
import { Patch } from './Patch'
import { RegularLevel } from './RegularLevel'
import { Terrain } from './Terrain'

/**
 * Depths 6-9. An abandoned underground prison: blood on the flagstones,
 * torches in the walls, and no tunnels -- every corridor here is a corridor
 * someone was marched down.
 *
 * PARTIAL PORT — the Wandmaker quest is not ported.
 */
export class PrisonLevel extends RegularLevel {
  constructor() {
    super()
    this.color1 = 0x6a723d
    this.color2 = 0x88924c
  }

  public override tilesTex(): string {
    return Assets.TILES_PRISON
  }

  public override waterTex(): string {
    return Assets.WATER_PRISON
  }

  protected water(): boolean[] {
    return Patch.generate(this.feeling === 'WATER' ? 0.65 : 0.45, 4)
  }

  protected grass(): boolean[] {
    return Patch.generate(this.feeling === 'GRASS' ? 0.6 : 0.4, 3)
  }

  /** The prison has no tunnels: what would be one is a lit passage instead. */
  protected override assignRoomType(): void {
    super.assignRoomType()

    for (const r of this.rooms) {
      if (r.type === 'TUNNEL') {
        r.type = 'PASSAGE'
      }
    }
  }

  protected override createMobs(): void {
    super.createMobs()
    skipped('PrisonLevel.createMobs Wandmaker quest (needs the npcs)')
  }

  protected override decorate(): void {
    // Blood stains gather in the corners, where something was cornered.
    for (let i = Level.WIDTH + 1; i < Level.LENGTH - Level.WIDTH - 1; i++) {
      if (this.map[i] === Terrain.EMPTY) {
        let c = 0.05
        if (this.map[i + 1] === Terrain.WALL && this.map[i + Level.WIDTH] === Terrain.WALL) {
          c += 0.2
        }
        if (this.map[i - 1] === Terrain.WALL && this.map[i + Level.WIDTH] === Terrain.WALL) {
          c += 0.2
        }
        if (this.map[i + 1] === Terrain.WALL && this.map[i - Level.WIDTH] === Terrain.WALL) {
          c += 0.2
        }
        if (this.map[i - 1] === Terrain.WALL && this.map[i - Level.WIDTH] === Terrain.WALL) {
          c += 0.2
        }
        if (Random.Float() < c) {
          this.map[i] = Terrain.EMPTY_DECO
        }
      }
    }

    // Torches go on walls that face into a room: the top row first...
    for (let i = 0; i < Level.WIDTH; i++) {
      if (
        this.map[i] === Terrain.WALL &&
        (this.map[i + Level.WIDTH] === Terrain.EMPTY || this.map[i + Level.WIDTH] === Terrain.EMPTY_SP) &&
        Random.Int(6) === 0
      ) {
        this.map[i] = Terrain.WALL_DECO
      }
    }

    // ...then any wall with another wall above it and floor below.
    for (let i = Level.WIDTH; i < Level.LENGTH - Level.WIDTH; i++) {
      if (
        this.map[i] === Terrain.WALL &&
        this.map[i - Level.WIDTH] === Terrain.WALL &&
        (this.map[i + Level.WIDTH] === Terrain.EMPTY || this.map[i + Level.WIDTH] === Terrain.EMPTY_SP) &&
        Random.Int(3) === 0
      ) {
        this.map[i] = Terrain.WALL_DECO
      }
    }

    // One sign in the entrance room, anywhere but on the stairs themselves.
    for (;;) {
      const pos = this.roomEntrance?.random() ?? this.entrance
      if (pos !== this.entrance) {
        this.map[pos] = Terrain.SIGN
        break
      }
    }
  }

  public override addVisuals(scene: Scene): void {
    super.addVisuals(scene)
    PrisonLevel.addTorches(this, scene)
  }

  /** Upstream's `addVisuals( Level, Scene )`; the boss level borrows it. */
  public static addTorches(level: Level, scene: Scene): void {
    for (let i = 0; i < Level.LENGTH; i++) {
      if (level.map[i] === Terrain.WALL_DECO) {
        scene.add(new Torch(i))
      }
    }
  }

  public override tileName(tile: number): string {
    switch (tile) {
      case Terrain.WATER:
        return 'Dark cold water.'
      default:
        return super.tileName(tile)
    }
  }

  public override tileDesc(tile: number): string {
    switch (tile) {
      case Terrain.EMPTY_DECO:
        return 'There are old blood stains on the floor.'
      case Terrain.BOOKSHELF:
        return 'This is probably a vestige of a prison library. Might it burn?'
      default:
        return super.tileDesc(tile)
    }
  }
}

/** A wall torch: a column of flame and a steady glow around it. */
class Torch extends Emitter {
  // Emitter already has a `pos` method; the cell takes a longer name.
  private cell: number

  constructor(pos: number) {
    super()

    this.cell = pos

    const p = DungeonTilemap.tileCenterToWorld(pos)
    this.pos(p.x - 1, p.y + 3, 2, 0)
    this.pour(FlameParticle.FACTORY, 0.15)

    this.add(new Halo(16, 0xffffcc, 0.2).pointAt(p.x, p.y))
  }

  public override update(): void {
    this.visible = Dungeon.visible[this.cell]
    if (this.visible) {
      super.update()
    }
  }
}

registerClass('com.watabou.pixeldungeon.levels.PrisonLevel', PrisonLevel)

bindLate('PrisonLevel', PrisonLevel)
