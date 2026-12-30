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
import { Emitter, Factory } from '@/watabou/noosa/particles/Emitter'
import { PixelParticle } from '@/watabou/noosa/particles/PixelParticle'
import { Random } from '@/watabou/utils/Random'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { DungeonTilemap } from '@/pixeldungeon/DungeonTilemap'
import { Level } from './Level'
import { Patch } from './Patch'
import { RegularLevel } from './RegularLevel'
import { Terrain } from './Terrain'
import { text } from '@/pixeldungeon/content/Strings'

/**
 * Depths 16-19. The dwarven metropolis: carpeted floors, bookshelves, and
 * chimneys smoking in the walls.
 */
export class CityLevel extends RegularLevel {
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
    return Patch.generate(this.feeling === 'WATER' ? 0.65 : 0.45, 4)
  }

  protected grass(): boolean[] {
    return Patch.generate(this.feeling === 'GRASS' ? 0.6 : 0.4, 3)
  }

  /** A city has streets, not tunnels. */
  protected override assignRoomType(): void {
    super.assignRoomType()

    for (const r of this.rooms) {
      if (r.type === 'TUNNEL') {
        r.type = 'PASSAGE'
      }
    }
  }

  protected override decorate(): void {
    for (let i = 0; i < Level.LENGTH; i++) {
      if (this.map[i] === Terrain.EMPTY && Random.Int(10) === 0) {
        this.map[i] = Terrain.EMPTY_DECO
      } else if (this.map[i] === Terrain.WALL && Random.Int(8) === 0) {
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

  protected override createItems(): void {
    super.createItems()
    late.Imp.Quest.spawn(this, this.roomEntrance)
  }

  public override tileName(tile: number): string {
    switch (tile) {
      case Terrain.WATER:
        return text('levels.CityLevel.tileName.WATER')
      case Terrain.HIGH_GRASS:
        return text('levels.CityLevel.tileName.HIGH_GRASS')
      default:
        return super.tileName(tile)
    }
  }

  public override tileDesc(tile: number): string {
    switch (tile) {
      case Terrain.ENTRANCE:
        return text('levels.CityLevel.tileDesc.ENTRANCE')
      case Terrain.EXIT:
        return text('levels.CityLevel.tileDesc.EXIT')
      case Terrain.WALL_DECO:
      case Terrain.EMPTY_DECO:
        return text('levels.CityLevel.tileDesc.EMPTY_DECO')
      case Terrain.EMPTY_SP:
        return text('levels.CityLevel.tileDesc.EMPTY_SP')
      case Terrain.STATUE:
      case Terrain.STATUE_SP:
        return text('levels.CityLevel.tileDesc.STATUE_SP')
      case Terrain.BOOKSHELF:
        return text('levels.CityLevel.tileDesc.BOOKSHELF')
      default:
        return super.tileDesc(tile)
    }
  }

  public override addVisuals(scene: Scene): void {
    super.addVisuals(scene)
    CityLevel.addSmoke(this, scene)
  }

  /** Upstream's `addVisuals( Level, Scene )`; the boss level borrows it. */
  public static addSmoke(level: Level, scene: Scene): void {
    for (let i = 0; i < Level.LENGTH; i++) {
      if (level.map[i] === Terrain.WALL_DECO) {
        scene.add(new Smoke(i))
      }
    }
  }
}

/** A chimney, smoking steadily. */
class Smoke extends Emitter {
  // Emitter already has a `pos` method; the cell takes a longer name.
  private cell: number

  private static readonly factory: Factory = new (class extends Factory {
    public emit(emitter: Emitter, _index: number, x: number, y: number): void {
      ;(emitter.recycle(SmokeParticle) as SmokeParticle).resetAt(x, y)
    }
  })()

  constructor(pos: number) {
    super()

    this.cell = pos

    const p = DungeonTilemap.tileCenterToWorld(pos)
    this.pos(p.x - 4, p.y - 2, 4, 0)
    this.pour(Smoke.factory, 0.2)
  }

  public override update(): void {
    this.visible = Dungeon.visible[this.cell]
    if (this.visible) {
      super.update()
    }
  }
}

/** One puff: drifts up and to the side, swelling as it thins. */
export class SmokeParticle extends PixelParticle {
  constructor() {
    super()

    this.setColor(0x000000)
    this.speed.set(Random.FloatMax(8), -Random.FloatMax(8))
  }

  /** Upstream's `reset( x, y )`; PixelParticle already has a wider one. */
  public resetAt(x: number, y: number): void {
    this.revive()

    this.x = x
    this.y = y

    this.left = this.lifespan = 2
  }

  public override update(): void {
    super.update()

    const p = this.left / this.lifespan
    // A quick fade in over the first fifth, then a long thin tail.
    this.am = p > 0.8 ? 1 - p : p * 0.25
    this.size(8 - p * 4)
  }
}

registerClass('com.watabou.pixeldungeon.levels.CityLevel', CityLevel)

bindLate('CityLevel', CityLevel)
