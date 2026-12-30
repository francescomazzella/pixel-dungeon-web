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
import { idiv } from '@/java/lang'
import type { Scene } from '@/watabou/noosa/Scene'
import { Random } from '@/watabou/utils/Random'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Actor } from '@/pixeldungeon/actors/Actor'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Yog } from '@/pixeldungeon/actors/mobs/Yog'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { FlameParticle } from '@/pixeldungeon/effects/particles/FlameParticle'
import type { Heap } from '@/pixeldungeon/items/Heap'
import type { Item } from '@/pixeldungeon/items/Item'
import { SkeletonKey } from '@/pixeldungeon/items/keys/SkeletonKey'
import { bindLate, optionalLate } from '@/pixeldungeon/late'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { HallsLevel } from './HallsLevel'
import { Level } from './Level'
import { Painter } from './painters/Painter'
import { Patch } from './Patch'
import { Terrain } from './Terrain'
import { text } from '@/pixeldungeon/content/Strings'

const ROOM_LEFT = idiv(Level.WIDTH, 2) - 1
const ROOM_RIGHT = idiv(Level.WIDTH, 2) + 1
const ROOM_TOP = idiv(Level.HEIGHT, 2) - 1
const ROOM_BOTTOM = idiv(Level.HEIGHT, 2) + 1

const STAIRS = 'stairs'
const ENTERED = 'entered'
// Upstream's key is misspelled; kept so saves written by either load in both.
const DROPPED = 'droppped'

/**
 * Depth 25. Five tall shafts cut through the rock, with a tiny cell in the
 * middle that the hero arrives in.
 *
 * Leaving the cell seals it with burning glyphs -- and takes the stairs with
 * it, so there is no way back up until Yog is dead and drops his key.
 */
export class HallsBossLevel extends Level {
  constructor() {
    super()
    this.color1 = 0x801500
    this.color2 = 0xa68521
    this.viewDistance = 3
  }

  private stairs = -1
  private enteredArena = false
  private keyDropped = false

  public override tilesTex(): string {
    return Assets.TILES_HALLS
  }

  public override waterTex(): string {
    return Assets.WATER_HALLS
  }

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(STAIRS, this.stairs)
    bundle.put(ENTERED, this.enteredArena)
    bundle.put(DROPPED, this.keyDropped)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    this.stairs = bundle.getInt(STAIRS)
    this.enteredArena = bundle.getBoolean(ENTERED)
    this.keyDropped = bundle.getBoolean(DROPPED)
  }

  protected override build(): boolean {
    // Five shafts, four cells wide, of differing heights.
    for (let i = 0; i < 5; i++) {
      const top = Random.IntRange(2, ROOM_TOP - 1)
      const bottom = Random.IntRange(ROOM_BOTTOM + 1, 22)

      Painter.fill(this, 2 + i * 4, top, 4, bottom - top + 1, Terrain.EMPTY)

      // The way out is at the head of the middle shaft.
      if (i === 2) {
        this.exit = i * 4 + 3 + (top - 1) * Level.WIDTH
      }

      for (let j = 0; j < 4; j++) {
        if (Random.Int(2) === 0) {
          const y = Random.IntRange(top + 1, bottom - 1)
          this.map[i * 4 + j + y * Level.WIDTH] = Terrain.WALL_DECO
        }
      }
    }

    this.map[this.exit] = Terrain.LOCKED_EXIT

    // The cell in the middle.
    Painter.fill(
      this,
      ROOM_LEFT - 1,
      ROOM_TOP - 1,
      ROOM_RIGHT - ROOM_LEFT + 3,
      ROOM_BOTTOM - ROOM_TOP + 3,
      Terrain.WALL,
    )
    Painter.fill(
      this,
      ROOM_LEFT,
      ROOM_TOP,
      ROOM_RIGHT - ROOM_LEFT + 1,
      ROOM_BOTTOM - ROOM_TOP + 1,
      Terrain.EMPTY,
    )

    this.entrance =
      Random.IntBetween(ROOM_LEFT + 1, ROOM_RIGHT - 1) +
      Random.IntBetween(ROOM_TOP + 1, ROOM_BOTTOM - 1) * Level.WIDTH
    this.map[this.entrance] = Terrain.ENTRANCE

    const patch = Patch.generate(0.45, 6)
    for (let i = 0; i < Level.LENGTH; i++) {
      if (this.map[i] === Terrain.EMPTY && patch[i]) {
        this.map[i] = Terrain.WATER
      }
    }

    return true
  }

  protected override decorate(): void {
    for (let i = 0; i < Level.LENGTH; i++) {
      if (this.map[i] === Terrain.EMPTY && Random.Int(10) === 0) {
        this.map[i] = Terrain.EMPTY_DECO
      }
    }
  }

  /** Nothing lives here but the god, and he waits until you step out. */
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
        pos =
          Random.IntRange(ROOM_LEFT, ROOM_RIGHT) + Random.IntRange(ROOM_TOP + 1, ROOM_BOTTOM) * Level.WIDTH
      } while (pos === this.entrance || this.map[pos] === Terrain.SIGN)
      this.drop(item, pos).type = 'SKELETON'
    }
  }

  public override randomRespawnCell(): number {
    return -1
  }

  public override press(cell: number, ch: Char | null): void {
    super.press(cell, ch)

    if (this.enteredArena || ch !== Dungeon.hero || cell === this.entrance) {
      return
    }

    this.enteredArena = true

    // The cell's walls light up, and the stairs with them.
    for (let i = ROOM_LEFT - 1; i <= ROOM_RIGHT + 1; i++) {
      this.doMagic((ROOM_TOP - 1) * Level.WIDTH + i)
      this.doMagic((ROOM_BOTTOM + 1) * Level.WIDTH + i)
    }
    for (let i = ROOM_TOP; i < ROOM_BOTTOM + 1; i++) {
      this.doMagic(i * Level.WIDTH + ROOM_LEFT - 1)
      this.doMagic(i * Level.WIDTH + ROOM_RIGHT + 1)
    }
    this.doMagic(this.entrance)

    GameScene.updateMap()
    Dungeon.observe()

    const boss = new Yog()
    do {
      boss.pos = Random.Int(Level.LENGTH)
    } while (!Level.passable[boss.pos] || Dungeon.visible[boss.pos])
    GameScene.addMob(boss)
    boss.spawnFists()

    // The way up is gone until the key is dropped.
    this.stairs = this.entrance
    this.entrance = -1
  }

  private doMagic(cell: number): void {
    Level.set(cell, Terrain.EMPTY_SP)
    CellEmitter.get(cell)?.start(FlameParticle.FACTORY, 0.1, 3)
  }

  /** Yog's key gives the stairs back. */
  public override drop(item: Item, cell: number): Heap {
    if (!this.keyDropped && item instanceof SkeletonKey) {
      this.keyDropped = true

      this.entrance = this.stairs
      Level.set(this.entrance, Terrain.ENTRANCE)
      GameScene.updateMapCell(this.entrance)
    }

    return super.drop(item, cell)
  }

  public override tileName(tile: number): string {
    switch (tile) {
      case Terrain.WATER:
        return text('levels.HallsBossLevel.tileName.WATER')
      case Terrain.GRASS:
        return text('levels.HallsBossLevel.tileName.GRASS')
      case Terrain.HIGH_GRASS:
        return text('levels.HallsBossLevel.tileName.HIGH_GRASS')
      case Terrain.STATUE:
      case Terrain.STATUE_SP:
        return text('levels.HallsBossLevel.tileName.STATUE_SP')
      default:
        return super.tileName(tile)
    }
  }

  public override tileDesc(tile: number): string {
    switch (tile) {
      case Terrain.WATER:
        return text('levels.HallsBossLevel.tileDesc.WATER')
      case Terrain.STATUE:
      case Terrain.STATUE_SP:
        return text('levels.HallsBossLevel.tileDesc.STATUE_SP')
      default:
        return super.tileDesc(tile)
    }
  }

  public override addVisuals(scene: Scene): void {
    // Upstream skips Level's own visuals here and lays only the fire vents.
    HallsLevel.addStreams(this, scene)
  }
}

registerClass('com.watabou.pixeldungeon.levels.HallsBossLevel', HallsBossLevel)

bindLate('HallsBossLevel', HallsBossLevel)
