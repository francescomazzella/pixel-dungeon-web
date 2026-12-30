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
import { Random } from '@/watabou/utils/Random'
import { Graph } from '@/watabou/utils/misc'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Bestiary } from '@/pixeldungeon/actors/mobs/Bestiary'
import type { Heap } from '@/pixeldungeon/items/Heap'
import type { Item } from '@/pixeldungeon/items/Item'
import { IronKey } from '@/pixeldungeon/items/keys/IronKey'
import { SkeletonKey } from '@/pixeldungeon/items/keys/SkeletonKey'
import { bindLate, optionalLate } from '@/pixeldungeon/late'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { Level } from './Level'
import { Painter } from './painters/Painter'
import { Patch } from './Patch'
import type { Scene } from '@/watabou/noosa/Scene'
import { PrisonLevel } from './PrisonLevel'
import { RegularLevel } from './RegularLevel'
import { Room } from './Room'
import { Terrain } from './Terrain'
import { text } from '@/pixeldungeon/content/Strings'

const ARENA = 'arena'
const DOOR = 'door'
const ENTERED = 'entered'
// Upstream's key is misspelled; kept so saves written by either load in both.
const DROPPED = 'droppped'

/**
 * Depth 10. The prison's arena: walking into it locks the door behind you and
 * wakes Tengu, and only his skeleton key opens it again.
 */
export class PrisonBossLevel extends RegularLevel {
  constructor() {
    super()
    this.color1 = 0x6a723d
    this.color2 = 0x88924c
  }

  private anteroom: Room | null = null
  private arenaDoor = 0
  private enteredArena = false
  private keyDropped = false

  public override tilesTex(): string {
    return Assets.TILES_PRISON
  }

  public override waterTex(): string {
    return Assets.WATER_PRISON
  }

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(ARENA, this.roomExit)
    bundle.put(DOOR, this.arenaDoor)
    bundle.put(ENTERED, this.enteredArena)
    bundle.put(DROPPED, this.keyDropped)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    this.roomExit = bundle.get(ARENA) as Room
    this.arenaDoor = bundle.getInt(DOOR)
    this.enteredArena = bundle.getBoolean(ENTERED)
    this.keyDropped = bundle.getBoolean(DROPPED)
  }

  protected override build(): boolean {
    if (!this.initRooms()) {
      return false
    }

    let distance: number
    let retry = 0
    do {
      if (retry++ > 10) {
        return false
      }

      // The entrance needs room to stand in; the arena needs room to fight in.
      let innerRetry = 0
      do {
        if (innerRetry++ > 10) {
          return false
        }
        this.roomEntrance = Random.element([...this.rooms]) as Room
      } while (this.roomEntrance.width() < 4 || this.roomEntrance.height() < 4)

      innerRetry = 0
      do {
        if (innerRetry++ > 10) {
          return false
        }
        this.roomExit = Random.element([...this.rooms]) as Room
      } while (
        this.roomExit === this.roomEntrance ||
        this.roomExit.width() < 7 ||
        this.roomExit.height() < 7 ||
        this.roomExit.top === 0
      )

      Graph.buildDistanceMap(this.rooms, this.roomExit)
      distance = Graph.buildPath(this.roomEntrance, this.roomExit)?.length ?? 0
    } while (distance < 3)

    this.roomEntrance.type = 'ENTRANCE'
    this.roomExit.type = 'BOSS_EXIT'

    let path = Graph.buildPath(this.roomEntrance, this.roomExit)
    if (path === null) {
      return false
    }
    Graph.setPrice(path, this.roomEntrance.distance)

    Graph.buildDistanceMap(this.rooms, this.roomExit)
    path = Graph.buildPath(this.roomEntrance, this.roomExit)
    if (path === null || path.length < 2) {
      return false
    }

    // The key waits one room short of the arena.
    this.anteroom = path[path.length - 2]
    this.anteroom.type = 'STANDARD'

    let room: Room = this.roomEntrance
    for (const next of path) {
      room.connect(next)
      room = next
    }

    for (const r of this.rooms) {
      if (r.type === 'NULL' && r.connected.size > 0) {
        r.type = 'PASSAGE'
      }
    }

    this.paint()

    // The arena door has to be reachable from below, or the fight is unwinnable.
    const r = [...this.roomExit.connected.keys()][0]
    if (this.roomExit.connected.get(r)?.y === this.roomExit.top) {
      return false
    }

    this.paintWater()
    this.paintGrass()

    this.placeTraps()

    return true
  }

  protected water(): boolean[] {
    return Patch.generate(0.45, 5)
  }

  protected grass(): boolean[] {
    return Patch.generate(0.3, 4)
  }

  protected override paintDoors(r: Room): void {
    for (const n of r.connected.keys()) {
      if (r.type === 'NULL') {
        continue
      }

      const door = r.connected.get(n)
      if (door === undefined || door === null) {
        continue
      }

      if (r.type === 'PASSAGE' && n.type === 'PASSAGE') {
        Painter.set(this, door.x + door.y * Level.WIDTH, Terrain.EMPTY)
      } else {
        Painter.set(this, door.x + door.y * Level.WIDTH, Terrain.DOOR)
      }
    }
  }

  /** Every trap here is poison, and placed loose rather than by room. */
  protected override placeTraps(): void {
    const nTraps = this.nTraps()
    for (let i = 0; i < nTraps; i++) {
      const trapPos = Random.Int(Level.LENGTH)
      if (this.map[trapPos] === Terrain.EMPTY) {
        this.map[trapPos] = Terrain.POISON_TRAP
      }
    }
  }

  protected override decorate(): void {
    // Heavier staining than the ordinary prison floors: this is the arena.
    for (let i = Level.WIDTH + 1; i < Level.LENGTH - Level.WIDTH - 1; i++) {
      if (this.map[i] === Terrain.EMPTY) {
        let c = 0.15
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

    for (let i = 0; i < Level.WIDTH; i++) {
      if (
        this.map[i] === Terrain.WALL &&
        (this.map[i + Level.WIDTH] === Terrain.EMPTY || this.map[i + Level.WIDTH] === Terrain.EMPTY_SP) &&
        Random.Int(4) === 0
      ) {
        this.map[i] = Terrain.WALL_DECO
      }
    }

    for (let i = Level.WIDTH; i < Level.LENGTH - Level.WIDTH; i++) {
      if (
        this.map[i] === Terrain.WALL &&
        this.map[i - Level.WIDTH] === Terrain.WALL &&
        (this.map[i + Level.WIDTH] === Terrain.EMPTY || this.map[i + Level.WIDTH] === Terrain.EMPTY_SP) &&
        Random.Int(2) === 0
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

    // The arena is sealed and floored with dead traps, which Tengu arms as
    // he blinks about.
    const exit = this.roomExit as Room
    const door = exit.entrance()
    this.arenaDoor = door.x + door.y * Level.WIDTH
    Painter.set(this, this.arenaDoor, Terrain.LOCKED_DOOR)

    Painter.fill(
      this,
      exit.left + 2,
      exit.top + 2,
      exit.width() - 3,
      exit.height() - 3,
      Terrain.INACTIVE_TRAP,
    )
  }

  /** Nothing lives here but the boss, and he is not placed until you walk in. */
  protected override createMobs(): void {}

  public override respawner(): Actor | null {
    return null
  }

  protected override createItems(): void {
    const anteroom = this.anteroom
    if (anteroom !== null) {
      let keyPos = anteroom.random()
      while (!Level.passable[keyPos]) {
        keyPos = anteroom.random()
      }
      this.drop(new IronKey(), keyPos).type = 'CHEST'
    }

    const Bones = optionalLate('Bones')
    const item = Bones === null ? null : Bones.get()
    if (item !== null) {
      let pos: number
      do {
        pos = this.roomEntrance?.random() ?? this.entrance
      } while (pos === this.entrance || this.map[pos] === Terrain.SIGN)
      this.drop(item, pos).type = 'SKELETON'
    }
  }

  public override press(cell: number, ch: Char | null): void {
    super.press(cell, ch)

    if (ch === Dungeon.hero && !this.enteredArena && this.roomExit?.insideCell(cell) === true) {
      this.enteredArena = true

      let pos: number
      do {
        pos = this.roomExit.random()
      } while (pos === cell || Actor.findChar(pos) !== null)

      const boss = Bestiary.mob(Dungeon.depth)
      boss.state = boss.HUNTING
      boss.pos = pos
      GameScene.addMob(boss)
      boss.notice()
      this.mobPress(boss)

      Level.set(this.arenaDoor, Terrain.LOCKED_DOOR)
      GameScene.updateMapCell(this.arenaDoor)
      Dungeon.observe()
    }
  }

  /** Tengu's key is what unlocks the arena again -- dropping it opens the door. */
  public override drop(item: Item, cell: number): Heap {
    if (!this.keyDropped && item instanceof SkeletonKey) {
      this.keyDropped = true

      Level.set(this.arenaDoor, Terrain.DOOR)
      GameScene.updateMapCell(this.arenaDoor)
      Dungeon.observe()
    }

    return super.drop(item, cell)
  }

  public override randomRespawnCell(): number {
    return -1
  }

  public override addVisuals(scene: Scene): void {
    // Upstream skips Level's own visuals here and lays only the torches.
    PrisonLevel.addTorches(this, scene)
  }

  public override tileName(tile: number): string {
    switch (tile) {
      case Terrain.WATER:
        return text('levels.PrisonBossLevel.tileName.WATER')
      default:
        return super.tileName(tile)
    }
  }

  public override tileDesc(tile: number): string {
    switch (tile) {
      case Terrain.EMPTY_DECO:
        return text('levels.PrisonBossLevel.tileDesc.EMPTY_DECO')
      default:
        return super.tileDesc(tile)
    }
  }
}

registerClass('com.watabou.pixeldungeon.levels.PrisonBossLevel', PrisonBossLevel)

bindLate('PrisonBossLevel', PrisonBossLevel)
