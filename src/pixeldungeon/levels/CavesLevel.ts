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
import { bindLate } from '@/pixeldungeon/late'
import type { Scene } from '@/watabou/noosa/Scene'
import { Game } from '@/watabou/noosa/Game'
import { Group } from '@/watabou/noosa/Group'
import { PixelParticle } from '@/watabou/noosa/particles/PixelParticle'
import { Random } from '@/watabou/utils/Random'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { DungeonTilemap } from '@/pixeldungeon/DungeonTilemap'
import { Level } from './Level'
import { Painter } from './painters/Painter'
import { Patch } from './Patch'
import { RegularLevel } from './RegularLevel'
import { Room } from './Room'
import { Terrain } from './Terrain'
import { text } from '@/pixeldungeon/content/Strings'

/**
 * Depths 11-14. Fluorescent moss and giant mushrooms, ore glittering in the
 * walls, and chasms opening between rooms that were never joined.
 *
 * The view is shorter here than above: `viewDistance` is 6, not 8.
 */
export class CavesLevel extends RegularLevel {
  constructor() {
    super()
    this.color1 = 0x534f3e
    this.color2 = 0xb9d661
    this.viewDistance = 6
  }

  public override tilesTex(): string {
    return Assets.TILES_CAVES
  }

  public override waterTex(): string {
    return Assets.WATER_CAVES
  }

  protected water(): boolean[] {
    return Patch.generate(this.feeling === 'WATER' ? 0.6 : 0.45, 6)
  }

  protected grass(): boolean[] {
    return Patch.generate(this.feeling === 'GRASS' ? 0.55 : 0.35, 3)
  }

  protected override assignRoomType(): void {
    super.assignRoomType()
    late.Blacksmith.Quest.spawn(this.rooms)
  }

  protected override decorate(): void {
    for (const room of this.rooms) {
      if (room.type !== 'STANDARD') {
        continue
      }
      if (room.width() <= 3 || room.height() <= 3) {
        continue
      }

      // Corners are knocked in at random, so rooms read as hewn rather than built.
      const s = room.square()
      const corners: [number, number, number][] = [
        [room.left + 1 + (room.top + 1) * Level.WIDTH, -1, -Level.WIDTH],
        [room.right - 1 + (room.top + 1) * Level.WIDTH, +1, -Level.WIDTH],
        [room.left + 1 + (room.bottom - 1) * Level.WIDTH, -1, +Level.WIDTH],
        [room.right - 1 + (room.bottom - 1) * Level.WIDTH, +1, +Level.WIDTH],
      ]
      for (const [corner, dx, dy] of corners) {
        if (
          Random.Int(s) > 8 &&
          this.map[corner + dx] === Terrain.WALL &&
          this.map[corner + dy] === Terrain.WALL
        ) {
          this.map[corner] = Terrain.WALL
        }
      }

      for (const n of room.connected.keys()) {
        if ((n.type === 'STANDARD' || n.type === 'TUNNEL') && Random.Int(3) === 0) {
          const door = room.connected.get(n)
          if (door !== undefined && door !== null) {
            Painter.set(this, door.x + door.y * Level.WIDTH, Terrain.EMPTY_DECO)
          }
        }
      }
    }

    // Rubble gathers against the walls: the more walls a cell touches, the likelier.
    for (let i = Level.WIDTH + 1; i < Level.LENGTH - Level.WIDTH; i++) {
      if (this.map[i] === Terrain.EMPTY) {
        let n = 0
        if (this.map[i + 1] === Terrain.WALL) n++
        if (this.map[i - 1] === Terrain.WALL) n++
        if (this.map[i + Level.WIDTH] === Terrain.WALL) n++
        if (this.map[i - Level.WIDTH] === Terrain.WALL) n++

        if (Random.Int(6) <= n) {
          this.map[i] = Terrain.EMPTY_DECO
        }
      }
    }

    // Ore veins, scattered through the rock.
    for (let i = 0; i < Level.LENGTH; i++) {
      if (this.map[i] === Terrain.WALL && Random.Int(12) === 0) {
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

    // No chasms on the floor above a boss: there is nowhere safe to drop to.
    if (Dungeon.bossLevelAt(Dungeon.depth + 1)) {
      return
    }

    // Where two rooms share a long wall but no door, the rock has given way.
    for (const r of this.rooms) {
      if (r.type !== 'STANDARD') {
        continue
      }
      for (const n of r.neigbours) {
        if (n.type !== 'STANDARD' || r.connected.has(n)) {
          continue
        }

        const w = r.intersect(n)
        if (w.left === w.right && w.bottom - w.top >= 5) {
          w.top += 2
          w.bottom -= 1
          w.right++
          Painter.fill(this, w.left, w.top, 1, w.height(), Terrain.CHASM)
        } else if (w.top === w.bottom && w.right - w.left >= 5) {
          w.left += 2
          w.right -= 1
          w.bottom++
          Painter.fill(this, w.left, w.top, w.width(), 1, Terrain.CHASM)
        }
      }
    }
  }

  public override tileName(tile: number): string {
    switch (tile) {
      case Terrain.GRASS:
        return text('levels.CavesLevel.tileName.GRASS')
      case Terrain.HIGH_GRASS:
        return text('levels.CavesLevel.tileName.HIGH_GRASS')
      case Terrain.WATER:
        return text('levels.CavesLevel.tileName.WATER')
      default:
        return super.tileName(tile)
    }
  }

  public override tileDesc(tile: number): string {
    switch (tile) {
      case Terrain.ENTRANCE:
        return text('levels.CavesLevel.tileDesc.ENTRANCE')
      case Terrain.EXIT:
        return text('levels.CavesLevel.tileDesc.EXIT')
      case Terrain.HIGH_GRASS:
        return text('levels.CavesLevel.tileDesc.HIGH_GRASS')
      case Terrain.WALL_DECO:
        return text('levels.CavesLevel.tileDesc.WALL_DECO')
      case Terrain.BOOKSHELF:
        return text('levels.CavesLevel.tileDesc.BOOKSHELF')
      default:
        return super.tileDesc(tile)
    }
  }

  public override addVisuals(scene: Scene): void {
    super.addVisuals(scene)
    CavesLevel.addVeins(this, scene)
  }

  /** Upstream's `addVisuals( Level, Scene )`; the boss level borrows it. */
  public static addVeins(level: Level, scene: Scene): void {
    for (let i = 0; i < Level.LENGTH; i++) {
      if (level.map[i] === Terrain.WALL_DECO) {
        scene.add(new Vein(i))
      }
    }
  }
}

/** One ore vein, catching the light every second or so. */
class Vein extends Group {
  // Group has no `pos`, but the sibling effects all name the cell this way.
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
      this.delay = Random.Float()

      const p = DungeonTilemap.tileToWorld(this.cell)
      ;(this.recycle(Sparkle) as Sparkle).resetAt(
        p.x + Random.FloatMax(DungeonTilemap.SIZE),
        p.y + Random.FloatMax(DungeonTilemap.SIZE),
      )
    }
  }
}

/** A single glint, swelling and fading in half a second. */
export class Sparkle extends PixelParticle {
  /** Upstream's `reset( x, y )`; PixelParticle already has a wider one. */
  public resetAt(x: number, y: number): void {
    this.revive()

    this.x = x
    this.y = y

    this.left = this.lifespan = 0.5
  }

  public override update(): void {
    super.update()

    const p = this.left / this.lifespan
    this.am = p < 0.5 ? p * 2 : (1 - p) * 2
    this.size(this.am * 2)
  }
}

registerClass('com.watabou.pixeldungeon.levels.CavesLevel', CavesLevel)

bindLate('CavesLevel', CavesLevel)
