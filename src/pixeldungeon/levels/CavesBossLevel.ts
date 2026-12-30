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
import { Camera } from '@/watabou/noosa/Camera'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Random } from '@/watabou/utils/Random'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Actor } from '@/pixeldungeon/actors/Actor'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Bestiary } from '@/pixeldungeon/actors/mobs/Bestiary'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { Speck } from '@/pixeldungeon/effects/Speck'
import type { Heap } from '@/pixeldungeon/items/Heap'
import type { Item } from '@/pixeldungeon/items/Item'
import { SkeletonKey } from '@/pixeldungeon/items/keys/SkeletonKey'
import { bindLate, optionalLate } from '@/pixeldungeon/late'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { CavesLevel } from './CavesLevel'
import { Level } from './Level'
import { Painter } from './painters/Painter'
import { Patch } from './Patch'
import { Terrain } from './Terrain'
import { text } from '@/pixeldungeon/content/Strings'

const ROOM_LEFT = idiv(Level.WIDTH, 2) - 2
const ROOM_RIGHT = idiv(Level.WIDTH, 2) + 2
const ROOM_TOP = idiv(Level.HEIGHT, 2) - 2
const ROOM_BOTTOM = idiv(Level.HEIGHT, 2) + 2

const DOOR = 'door'
const ENTERED = 'entered'
// Upstream's key is misspelled; kept so saves written by either load in both.
const DROPPED = 'droppped'

/**
 * Depth 15. Not a room level at all: eight overlapping rectangles gouged out
 * of the rock, with a sealed chamber in the middle that the hero starts in.
 *
 * Stepping outside that chamber walls it up behind you and wakes DM-300
 * somewhere out of sight. Its key opens the way again.
 */
export class CavesBossLevel extends Level {
  constructor() {
    super()
    this.color1 = 0x534f3e
    this.color2 = 0xb9d661
    this.viewDistance = 6
  }

  private arenaDoor = 0
  private enteredArena = false
  private keyDropped = false

  public override tilesTex(): string {
    return Assets.TILES_CAVES
  }

  public override waterTex(): string {
    return Assets.WATER_CAVES
  }

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(DOOR, this.arenaDoor)
    bundle.put(ENTERED, this.enteredArena)
    bundle.put(DROPPED, this.keyDropped)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    this.arenaDoor = bundle.getInt(DOOR)
    this.enteredArena = bundle.getBoolean(ENTERED)
    this.keyDropped = bundle.getBoolean(DROPPED)
  }

  protected override build(): boolean {
    // Eight broad slabs, each overlapping the middle, carve out the cavern.
    let topMost = Number.MAX_SAFE_INTEGER

    for (let i = 0; i < 8; i++) {
      let left: number
      let right: number
      let top: number
      let bottom: number

      if (Random.Int(2) === 0) {
        left = Random.IntBetween(1, ROOM_LEFT - 3)
        right = ROOM_RIGHT + 3
      } else {
        left = ROOM_LEFT - 3
        right = Random.IntBetween(ROOM_RIGHT + 3, Level.WIDTH - 1)
      }

      if (Random.Int(2) === 0) {
        top = Random.IntBetween(2, ROOM_TOP - 3)
        bottom = ROOM_BOTTOM + 3
      } else {
        // Upstream reads ROOM_LEFT here, not ROOM_TOP. Kept: the two are equal
        // on a 32x32 map, so it has never shown, and changing it would change
        // the layouts this port generates from upstream's.
        top = ROOM_LEFT - 3
        bottom = Random.IntBetween(ROOM_TOP + 3, Level.HEIGHT - 1)
      }

      Painter.fill(this, left, top, right - left + 1, bottom - top + 1, Terrain.EMPTY)

      // The exit goes in whichever slab reached highest.
      if (top < topMost) {
        topMost = top
        this.exit = Random.IntBetween(left, right) + (top - 1) * Level.WIDTH
      }
    }

    this.map[this.exit] = Terrain.LOCKED_EXIT

    for (let i = 0; i < Level.LENGTH; i++) {
      if (this.map[i] === Terrain.EMPTY && Random.Int(6) === 0) {
        this.map[i] = Terrain.INACTIVE_TRAP
      }
    }

    // The starting chamber: walled, with a line of toxic traps along its top.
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
      ROOM_TOP + 1,
      ROOM_RIGHT - ROOM_LEFT + 1,
      ROOM_BOTTOM - ROOM_TOP,
      Terrain.EMPTY,
    )
    Painter.fill(this, ROOM_LEFT, ROOM_TOP, ROOM_RIGHT - ROOM_LEFT + 1, 1, Terrain.TOXIC_TRAP)

    this.arenaDoor = Random.IntBetween(ROOM_LEFT, ROOM_RIGHT) + (ROOM_BOTTOM + 1) * Level.WIDTH
    this.map[this.arenaDoor] = Terrain.DOOR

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
    for (let i = Level.WIDTH + 1; i < Level.LENGTH - Level.WIDTH; i++) {
      if (this.map[i] === Terrain.EMPTY) {
        let n = 0
        if (this.map[i + 1] === Terrain.WALL) n++
        if (this.map[i - 1] === Terrain.WALL) n++
        if (this.map[i + Level.WIDTH] === Terrain.WALL) n++
        if (this.map[i - Level.WIDTH] === Terrain.WALL) n++

        if (Random.Int(8) <= n) {
          this.map[i] = Terrain.EMPTY_DECO
        }
      }
    }

    for (let i = 0; i < Level.LENGTH; i++) {
      if (this.map[i] === Terrain.WALL && Random.Int(8) === 0) {
        this.map[i] = Terrain.WALL_DECO
      }
    }

    let sign: number
    do {
      sign = Random.IntBetween(ROOM_LEFT, ROOM_RIGHT) + Random.IntBetween(ROOM_TOP, ROOM_BOTTOM) * Level.WIDTH
    } while (sign === this.entrance)
    this.map[sign] = Terrain.SIGN
  }

  /** Nothing lives here but the boss, and he is not placed until you step out. */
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

    if (!this.enteredArena && this.outsideEntraceRoom(cell) && ch === Dungeon.hero) {
      this.enteredArena = true

      const boss = Bestiary.mob(Dungeon.depth)
      boss.state = boss.HUNTING
      // Placed out of sight, so it arrives as a sound before a shape.
      do {
        boss.pos = Random.Int(Level.LENGTH)
      } while (!Level.passable[boss.pos] || !this.outsideEntraceRoom(boss.pos) || Dungeon.visible[boss.pos])
      GameScene.addMob(boss)

      // The chamber seals itself behind the hero.
      Level.set(this.arenaDoor, Terrain.WALL)
      GameScene.updateMapCell(this.arenaDoor)
      Dungeon.observe()

      CellEmitter.get(this.arenaDoor)?.start(Speck.factory(Speck.ROCK), 0.07, 10)
      Camera.main?.shake(3, 0.7)
      Sample.INSTANCE.play(Assets.SND_ROCKS)
    }
  }

  /** DM-300's key brings the wall down again. */
  public override drop(item: Item, cell: number): Heap {
    if (!this.keyDropped && item instanceof SkeletonKey) {
      this.keyDropped = true

      CellEmitter.get(this.arenaDoor)?.start(Speck.factory(Speck.ROCK), 0.07, 10)
      Level.set(this.arenaDoor, Terrain.EMPTY_DECO)
      GameScene.updateMapCell(this.arenaDoor)
      Dungeon.observe()
    }

    return super.drop(item, cell)
  }

  private outsideEntraceRoom(cell: number): boolean {
    const cx = cell % Level.WIDTH
    const cy = idiv(cell, Level.WIDTH)
    return cx < ROOM_LEFT - 1 || cx > ROOM_RIGHT + 1 || cy < ROOM_TOP - 1 || cy > ROOM_BOTTOM + 1
  }

  public override tileName(tile: number): string {
    switch (tile) {
      case Terrain.GRASS:
        return text('levels.CavesBossLevel.tileName.GRASS')
      case Terrain.HIGH_GRASS:
        return text('levels.CavesBossLevel.tileName.HIGH_GRASS')
      case Terrain.WATER:
        return text('levels.CavesBossLevel.tileName.WATER')
      default:
        return super.tileName(tile)
    }
  }

  public override tileDesc(tile: number): string {
    switch (tile) {
      case Terrain.ENTRANCE:
        return text('levels.CavesBossLevel.tileDesc.ENTRANCE')
      case Terrain.EXIT:
        return text('levels.CavesBossLevel.tileDesc.EXIT')
      case Terrain.HIGH_GRASS:
        return text('levels.CavesBossLevel.tileDesc.HIGH_GRASS')
      case Terrain.WALL_DECO:
        return text('levels.CavesBossLevel.tileDesc.WALL_DECO')
      default:
        return super.tileDesc(tile)
    }
  }

  public override addVisuals(scene: Scene): void {
    // Upstream skips Level's own visuals here and lays only the veins.
    CavesLevel.addVeins(this, scene)
  }
}

registerClass('com.watabou.pixeldungeon.levels.CavesBossLevel', CavesBossLevel)

bindLate('CavesBossLevel', CavesBossLevel)
