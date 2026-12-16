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
import { Game } from '@/watabou/noosa/Game'
import { Emitter, Factory } from '@/watabou/noosa/particles/Emitter'
import { PixelParticle } from '@/watabou/noosa/particles/PixelParticle'
import { ColorMath } from '@/watabou/utils/misc'
import { DungeonTilemap } from '@/pixeldungeon/DungeonTilemap'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { skipped } from '@/java/notPorted'
import { registerClass } from '@/java/registry'
import { bindLate, optionalLate } from '@/pixeldungeon/late'
import { Random } from '@/watabou/utils/Random'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Level } from './Level'
import { Patch } from './Patch'
import { RegularLevel } from './RegularLevel'
import { Terrain } from './Terrain'

/**
 * Depths 1-4. Murky water, mossy floors, and wall sinks dripping into the pools.
 *
 * PARTIAL PORT — vertical slice. Layout and decoration are ported; the Sad
 * Ghost quest, the dew vial drop, and the dripping-sink visuals are not.
 */
export class SewerLevel extends RegularLevel {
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

  protected water(): boolean[] {
    return Patch.generate(this.feeling === 'WATER' ? 0.6 : 0.45, 5)
  }

  protected grass(): boolean[] {
    return Patch.generate(this.feeling === 'GRASS' ? 0.6 : 0.4, 4)
  }

  protected override decorate(): void {
    const { map } = this
    const { WIDTH, LENGTH } = Level

    for (let i = 0; i < WIDTH; i++) {
      if (map[i] === Terrain.WALL && map[i + WIDTH] === Terrain.WATER && Random.Int(4) === 0) {
        map[i] = Terrain.WALL_DECO
      }
    }

    for (let i = WIDTH; i < LENGTH - WIDTH; i++) {
      if (
        map[i] === Terrain.WALL &&
        map[i - WIDTH] === Terrain.WALL &&
        map[i + WIDTH] === Terrain.WATER &&
        Random.Int(2) === 0
      ) {
        map[i] = Terrain.WALL_DECO
      }
    }

    for (let i = WIDTH + 1; i < LENGTH - WIDTH - 1; i++) {
      if (map[i] === Terrain.EMPTY) {
        const count =
          (map[i + 1] === Terrain.WALL ? 1 : 0) +
          (map[i - 1] === Terrain.WALL ? 1 : 0) +
          (map[i + WIDTH] === Terrain.WALL ? 1 : 0) +
          (map[i - WIDTH] === Terrain.WALL ? 1 : 0)

        if (Random.Int(16) < count * count) {
          map[i] = Terrain.EMPTY_DECO
        }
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

  public override addVisuals(scene: Scene): void {
    super.addVisuals(scene)
    SewerLevel.addSinks(this, scene)
  }

  /** Upstream's `addVisuals( Level, Scene )`; the boss level borrows it. */
  public static addSinks(level: Level, scene: Scene): void {
    for (let i = 0; i < Level.LENGTH; i++) {
      if (level.map[i] === Terrain.WALL_DECO) {
        scene.add(new Sink(i))
      }
    }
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
      case Terrain.BOOKSHELF:
        return 'The bookshelf is packed with cheap useless books. Might it burn?'
      default:
        return super.tileDesc(tile)
    }
  }

  protected override createMobs(): void {
    super.createMobs()

    skipped('SewerLevel.createMobs Ghost.Quest.spawn')
  }

  protected override createItems(): void {
    // DewVial comes through `late` for the cycle reason in late.ts; a build
    // without it simply places no vial.
    const DewVial = optionalLate('DewVial')
    if (DewVial !== null && Dungeon.dewVial && Random.Int(4 - Dungeon.depth) === 0) {
      this.addItemToSpawn(new DewVial())
      Dungeon.dewVial = false
    }

    super.createItems()
  }
}

/** A wall sink, dribbling into the water below and rippling it. */
class Sink extends Emitter {
  // Emitter already has a `pos` method; the cell takes a longer name.
  private cell: number
  private rippleDelay = 0

  private static readonly factory: Factory = new (class extends Factory {
    public emit(emitter: Emitter, _index: number, x: number, y: number): void {
      ;(emitter.recycle(WaterParticle) as WaterParticle).resetAt(x, y)
    }
  })()

  constructor(pos: number) {
    super()

    this.cell = pos

    const p = DungeonTilemap.tileCenterToWorld(pos)
    this.pos(p.x - 2, p.y + 1, 4, 0)
    this.pour(Sink.factory, 0.05)
  }

  public override update(): void {
    this.visible = Dungeon.visible[this.cell]
    if (!this.visible) {
      return
    }

    super.update()

    this.rippleDelay -= Game.elapsed
    if (this.rippleDelay <= 0) {
      // The ripple lands in the cell below, raised half a tile so it sits on
      // the water's surface rather than the tile's top edge.
      const ripple = GameScene.ripple(this.cell + Level.WIDTH)
      if (ripple !== null) {
        ripple.y -= DungeonTilemap.SIZE / 2
      }
      this.rippleDelay = Random.FloatRange(0.2, 0.3)
    }
  }
}

/** One drop from a sink: sewer-green, falling and fading. */
export class WaterParticle extends PixelParticle {
  constructor() {
    super()

    this.acc.y = 50
    this.am = 0.5

    this.setColor(ColorMath.random(0xb6ccc2, 0x3b6653))
    this.size(2)
  }

  /** Upstream's `reset( x, y )`; PixelParticle already has a wider one. */
  public resetAt(x: number, y: number): void {
    this.revive()

    this.x = x
    this.y = y

    this.speed.set(Random.FloatRange(-2, +2), 0)

    this.left = this.lifespan = 0.5
  }
}

registerClass('com.watabou.pixeldungeon.levels.SewerLevel', SewerLevel)

// Dungeon.newLevel builds this through `late`; see late.ts.
bindLate('SewerLevel', SewerLevel)
