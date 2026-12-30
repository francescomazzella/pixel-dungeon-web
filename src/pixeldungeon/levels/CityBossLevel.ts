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
import { AlphaTweener } from '@/watabou/noosa/tweeners/AlphaTweener'
import { Random } from '@/watabou/utils/Random'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Actor } from '@/pixeldungeon/actors/Actor'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Bestiary } from '@/pixeldungeon/actors/mobs/Bestiary'
import type { Heap } from '@/pixeldungeon/items/Heap'
import type { Item } from '@/pixeldungeon/items/Item'
import { SkeletonKey } from '@/pixeldungeon/items/keys/SkeletonKey'
import { bindLate, optionalLate } from '@/pixeldungeon/late'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { CityLevel } from './CityLevel'
import { Level } from './Level'
import { Painter } from './painters/Painter'
import { Terrain } from './Terrain'
import { text } from '@/pixeldungeon/content/Strings'

const TOP = 2
const HALL_WIDTH = 7
const HALL_HEIGHT = 15
const CHAMBER_HEIGHT = 3

const LEFT = idiv(Level.WIDTH - HALL_WIDTH, 2)
const CENTER = LEFT + idiv(HALL_WIDTH, 2)

const DOOR = 'door'
const ENTERED = 'entered'
// Upstream's key is misspelled; kept so saves written by either load in both.
const DROPPED = 'droppped'

/**
 * Depth 20. A throne hall, carpeted down the middle and lined with statues,
 * with two pedestals halfway along it -- the King fights from those, and calls
 * his court up from them.
 *
 * The hero starts in a small library below the hall; stepping up into it locks
 * the door behind him.
 */
export class CityBossLevel extends Level {
  constructor() {
    super()
    this.color1 = 0x4b6636
    this.color2 = 0xf2f2f2
  }

  private arenaDoor = 0
  private enteredArena = false
  private keyDropped = false

  public override tilesTex(): string {
    return Assets.TILES_CITY
  }

  public override waterTex(): string {
    return Assets.WATER_CITY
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
    Painter.fill(this, LEFT, TOP, HALL_WIDTH, HALL_HEIGHT, Terrain.EMPTY)
    // The carpet runs the length of the hall.
    Painter.fill(this, CENTER, TOP, 1, HALL_HEIGHT, Terrain.EMPTY_SP)

    // Statues down both sides, every other row.
    let y = TOP + 1
    while (y < TOP + HALL_HEIGHT) {
      this.map[y * Level.WIDTH + CENTER - 2] = Terrain.STATUE_SP
      this.map[y * Level.WIDTH + CENTER + 2] = Terrain.STATUE_SP
      y += 2
    }

    const left = CityBossLevel.pedestal(true)
    const right = CityBossLevel.pedestal(false)
    this.map[left] = Terrain.PEDESTAL
    this.map[right] = Terrain.PEDESTAL
    for (let i = left + 1; i < right; i++) {
      this.map[i] = Terrain.EMPTY_SP
    }

    this.exit = (TOP - 1) * Level.WIDTH + CENTER
    this.map[this.exit] = Terrain.LOCKED_EXIT

    this.arenaDoor = (TOP + HALL_HEIGHT) * Level.WIDTH + CENTER
    this.map[this.arenaDoor] = Terrain.DOOR

    // The library below, walled with bookshelves.
    Painter.fill(this, LEFT, TOP + HALL_HEIGHT + 1, HALL_WIDTH, CHAMBER_HEIGHT, Terrain.EMPTY)
    Painter.fill(this, LEFT, TOP + HALL_HEIGHT + 1, 1, CHAMBER_HEIGHT, Terrain.BOOKSHELF)
    Painter.fill(this, LEFT + HALL_WIDTH - 1, TOP + HALL_HEIGHT + 1, 1, CHAMBER_HEIGHT, Terrain.BOOKSHELF)

    this.entrance =
      (TOP + HALL_HEIGHT + 2 + Random.Int(CHAMBER_HEIGHT - 1)) * Level.WIDTH +
      LEFT +
      Random.Int(HALL_WIDTH - 2)
    this.map[this.entrance] = Terrain.ENTRANCE

    return true
  }

  protected override decorate(): void {
    for (let i = 0; i < Level.LENGTH; i++) {
      if (this.map[i] === Terrain.EMPTY && Random.Int(10) === 0) {
        this.map[i] = Terrain.EMPTY_DECO
      } else if (this.map[i] === Terrain.WALL && Random.Int(8) === 0) {
        this.map[i] = Terrain.WALL_DECO
      }
    }

    const sign = this.arenaDoor + Level.WIDTH + 1
    this.map[sign] = Terrain.SIGN
  }

  /** The two cells the King fights from, halfway along the hall. */
  public static pedestal(left: boolean): number {
    const row = (TOP + idiv(HALL_HEIGHT, 2)) * Level.WIDTH
    return left ? row + CENTER - 2 : row + CENTER + 2
  }

  /** Nothing lives here but the King, and he is not placed until you step up. */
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
          Random.IntRange(LEFT + 1, LEFT + HALL_WIDTH - 2) +
          Random.IntRange(TOP + HALL_HEIGHT + 1, TOP + HALL_HEIGHT + CHAMBER_HEIGHT) * Level.WIDTH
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

      // Tries twenty times for a cell out of sight, then settles for any.
      let count = 0
      do {
        boss.pos = Random.Int(Level.LENGTH)
      } while (
        !Level.passable[boss.pos] ||
        !this.outsideEntraceRoom(boss.pos) ||
        (Dungeon.visible[boss.pos] && count++ < 20)
      )
      GameScene.addMob(boss)

      // If he did land in view, he fades in rather than appearing outright.
      if (Dungeon.visible[boss.pos] && boss.sprite !== null) {
        boss.notice()
        boss.sprite.setAlpha(0)
        boss.sprite.parent?.add(new AlphaTweener(boss.sprite, 1, 0.1))
      }

      Level.set(this.arenaDoor, Terrain.LOCKED_DOOR)
      GameScene.updateMapCell(this.arenaDoor)
      Dungeon.observe()
    }
  }

  /** The King's key unlocks the hall again. */
  public override drop(item: Item, cell: number): Heap {
    if (!this.keyDropped && item instanceof SkeletonKey) {
      this.keyDropped = true

      Level.set(this.arenaDoor, Terrain.DOOR)
      GameScene.updateMapCell(this.arenaDoor)
      Dungeon.observe()
    }

    return super.drop(item, cell)
  }

  /** Anything above the door's row is in the hall rather than the library. */
  private outsideEntraceRoom(cell: number): boolean {
    return idiv(cell, Level.WIDTH) < idiv(this.arenaDoor, Level.WIDTH)
  }

  public override tileName(tile: number): string {
    switch (tile) {
      case Terrain.WATER:
        return text('levels.CityBossLevel.tileName.WATER')
      case Terrain.HIGH_GRASS:
        return text('levels.CityBossLevel.tileName.HIGH_GRASS')
      default:
        return super.tileName(tile)
    }
  }

  public override tileDesc(tile: number): string {
    switch (tile) {
      case Terrain.ENTRANCE:
        return text('levels.CityBossLevel.tileDesc.ENTRANCE')
      case Terrain.EXIT:
        return text('levels.CityBossLevel.tileDesc.EXIT')
      case Terrain.WALL_DECO:
      case Terrain.EMPTY_DECO:
        return text('levels.CityBossLevel.tileDesc.EMPTY_DECO')
      case Terrain.EMPTY_SP:
        return text('levels.CityBossLevel.tileDesc.EMPTY_SP')
      case Terrain.STATUE:
      case Terrain.STATUE_SP:
        return text('levels.CityBossLevel.tileDesc.STATUE_SP')
      case Terrain.BOOKSHELF:
        return text('levels.CityBossLevel.tileDesc.BOOKSHELF')
      default:
        return super.tileDesc(tile)
    }
  }

  public override addVisuals(scene: Scene): void {
    // Upstream skips Level's own visuals here and lays only the chimneys.
    CityLevel.addSmoke(this, scene)
  }
}

registerClass('com.watabou.pixeldungeon.levels.CityBossLevel', CityBossLevel)

bindLate('CityBossLevel', CityBossLevel)
