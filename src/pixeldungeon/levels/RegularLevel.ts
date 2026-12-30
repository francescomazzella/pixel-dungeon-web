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
import { idiv, toInt } from '@/java/lang'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Graph } from '@/watabou/utils/misc'
import { Random } from '@/watabou/utils/Random'
import { Generator } from '@/pixeldungeon/items/Generator'
import type { HeapType } from '@/pixeldungeon/items/Heap'
import { Rect } from '@/watabou/utils/Rect'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Bestiary } from '@/pixeldungeon/actors/mobs/Bestiary'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { type Feeling, Level } from './Level'
import { Patch } from './Patch'
import { TRAPS, type PatchDef } from '@/pixeldungeon/content/types'
import { Painter } from './painters/Painter'
import { Door, Room, type RoomType } from './Room'
import { late, optionalLate } from '@/pixeldungeon/late'
import { Terrain } from './Terrain'

/**
 * A level built from rooms: recursively split the map into rectangles, connect
 * them into a graph with a guaranteed entrance-to-exit path, assign room types,
 * then paint everything, pour water and grass, and scatter traps.
 */
export abstract class RegularLevel extends Level {
  protected rooms = new Set<Room>()

  protected roomEntrance: Room = null as unknown as Room
  protected roomExit: Room = null as unknown as Room

  protected specials: RoomType[] = []

  public secretDoors = 0

  protected override build(): boolean {
    if (!this.initRooms()) {
      return false
    }

    let distance: number
    let retry = 0
    const minDistance = toInt(Math.sqrt(this.rooms.size))
    do {
      do {
        this.roomEntrance = Random.elementOf(this.rooms) as Room
      } while (this.roomEntrance.width() < 4 || this.roomEntrance.height() < 4)

      do {
        this.roomExit = Random.elementOf(this.rooms) as Room
      } while (this.roomExit === this.roomEntrance || this.roomExit.width() < 4 || this.roomExit.height() < 4)

      Graph.buildDistanceMap(this.rooms, this.roomExit)
      distance = this.roomEntrance.getDistance()

      if (retry++ > 10) {
        return false
      }
    } while (distance < minDistance)

    this.roomEntrance.type = 'ENTRANCE'
    this.roomExit.type = 'EXIT'

    const connected = new Set<Room>()
    connected.add(this.roomEntrance)

    Graph.buildDistanceMap(this.rooms, this.roomExit)
    let path = Graph.buildPath(this.roomEntrance, this.roomExit)
    if (path === null) {
      // Upstream dereferences the null and crashes when the entrance is cut
      // off from the exit; retrying generation is what it would want.
      return false
    }

    let room = this.roomEntrance
    for (const next of path) {
      room.connect(next)
      room = next
      connected.add(room)
    }

    Graph.setPrice(path, this.roomEntrance.distance)

    Graph.buildDistanceMap(this.rooms, this.roomExit)
    path = Graph.buildPath(this.roomEntrance, this.roomExit)
    if (path === null) {
      return false
    }

    room = this.roomEntrance
    for (const next of path) {
      room.connect(next)
      room = next
      connected.add(room)
    }

    const nConnected = toInt(this.rooms.size * Random.FloatRange(0.5, 0.7))
    while (connected.size < nConnected) {
      const cr = Random.elementOf(connected) as Room
      const or = Random.elementOf(cr.neigbours)
      if (or !== null && !connected.has(or)) {
        cr.connect(or)
        connected.add(or)
      }
    }

    if (Dungeon.shopOnLevel()) {
      let shop: Room | null = null
      for (const r of this.roomEntrance.connected.keys()) {
        if (r.connected.size === 1 && r.width() >= 5 && r.height() >= 5) {
          shop = r
          break
        }
      }

      if (shop === null) {
        return false
      } else {
        shop.type = 'SHOP'
      }
    }

    this.specials = [...Room.SPECIALS]
    if (Dungeon.bossLevelAt(Dungeon.depth + 1)) {
      this.removeSpecial('WEAK_FLOOR')
    }
    this.assignRoomType()

    this.paint()
    this.paintWater()
    this.paintGrass()

    this.placeTraps()

    return true
  }

  /** `ArrayList.remove( Object )`: drop the first occurrence, if any. */
  private removeSpecial(type: RoomType): void {
    const index = this.specials.indexOf(type)
    if (index !== -1) {
      this.specials.splice(index, 1)
    }
  }

  protected initRooms(): boolean {
    this.rooms = new Set<Room>()
    this.split(new Rect(0, 0, Level.WIDTH - 1, Level.HEIGHT - 1))

    if (this.rooms.size < 8) {
      return false
    }

    const ra = [...this.rooms]
    for (let i = 0; i < ra.length - 1; i++) {
      for (let j = i + 1; j < ra.length; j++) {
        ra[i].addNeigbour(ra[j])
      }
    }

    return true
  }

  protected assignRoomType(): void {
    let specialRooms = 0

    for (const r of this.rooms) {
      if (r.type === 'NULL' && r.connected.size === 1) {
        if (
          this.specials.length > 0 &&
          r.width() > 3 &&
          r.height() > 3 &&
          Random.Int(specialRooms * specialRooms + 2) === 0
        ) {
          if (Level.pitRoomNeeded) {
            r.type = 'PIT'
            Level.pitRoomNeeded = false

            this.removeSpecial('ARMORY')
            this.removeSpecial('CRYPT')
            this.removeSpecial('LABORATORY')
            this.removeSpecial('LIBRARY')
            this.removeSpecial('STATUE')
            this.removeSpecial('TREASURY')
            this.removeSpecial('VAULT')
            this.removeSpecial('WEAK_FLOOR')
          } else if (Dungeon.depth % 5 === 2 && this.specials.includes('LABORATORY')) {
            r.type = 'LABORATORY'
          } else {
            const n = this.specials.length
            r.type = this.specials[Math.min(Random.Int(n), Random.Int(n))]
            if (r.type === 'WEAK_FLOOR') {
              Level.weakFloorCreated = true
            }
          }

          Room.useType(r.type)
          this.removeSpecial(r.type)
          specialRooms++
        } else if (Random.Int(2) === 0) {
          const neigbours = new Set<Room>()
          for (const n of r.neigbours) {
            if (!r.connected.has(n) && !Room.SPECIALS.includes(n.type) && n.type !== 'PIT') {
              neigbours.add(n)
            }
          }
          if (neigbours.size > 1) {
            r.connect(Random.elementOf(neigbours) as Room)
          }
        }
      }
    }

    let count = 0
    for (const r of this.rooms) {
      if (r.type === 'NULL') {
        const connections = r.connected.size
        if (connections === 0) {
          // An unreachable room stays solid rock.
        } else if (Random.Int(connections * connections) === 0) {
          r.type = 'STANDARD'
          count++
        } else {
          r.type = 'TUNNEL'
        }
      }
    }

    while (count < 4) {
      const r = this.randomRoom('TUNNEL', 1)
      if (r !== null) {
        r.type = 'STANDARD'
        count++
      }
    }
  }

  protected paintWater(): void {
    const lake = this.water()
    for (let i = 0; i < Level.LENGTH; i++) {
      if (this.map[i] === Terrain.EMPTY && lake[i]) {
        this.map[i] = Terrain.WATER
      }
    }
  }

  protected paintGrass(): void {
    const grass = this.grass()
    const W = Level.WIDTH

    if (this.feeling === 'GRASS') {
      for (const room of this.rooms) {
        if (room.type !== 'NULL' && room.type !== 'PASSAGE' && room.type !== 'TUNNEL') {
          grass[room.left + 1 + (room.top + 1) * W] = true
          grass[room.right - 1 + (room.top + 1) * W] = true
          grass[room.left + 1 + (room.bottom - 1) * W] = true
          grass[room.right - 1 + (room.bottom - 1) * W] = true
        }
      }
    }

    for (let i = W + 1; i < Level.LENGTH - W - 1; i++) {
      if (this.map[i] === Terrain.EMPTY && grass[i]) {
        let count = 1
        for (const n of Level.NEIGHBOURS8) {
          if (grass[i + n]) {
            count++
          }
        }
        this.map[i] = Random.Float() < count / 12 ? Terrain.HIGH_GRASS : Terrain.GRASS
      }
    }
  }

  /** The region's water and grass: upstream's per-class `water()` and `grass()`. */
  protected water(): boolean[] {
    return this.patch(this.region().water, 'WATER')
  }

  protected grass(): boolean[] {
    return this.patch(this.region().grass, 'GRASS')
  }

  private patch(def: PatchDef, feeling: Feeling): boolean[] {
    return Patch.generate(this.feeling === feeling ? (def.feelingFill ?? def.fill) : def.fill, def.smooth)
  }

  protected placeTraps(): void {
    const nTraps = this.nTraps()
    const trapChances = this.trapChances()

    for (let i = 0; i < nTraps; i++) {
      const trapPos = Random.Int(Level.LENGTH)

      if (this.map[trapPos] === Terrain.EMPTY) {
        switch (Random.chances(trapChances)) {
          case 0:
            this.map[trapPos] = Terrain.SECRET_TOXIC_TRAP
            break
          case 1:
            this.map[trapPos] = Terrain.SECRET_FIRE_TRAP
            break
          case 2:
            this.map[trapPos] = Terrain.SECRET_PARALYTIC_TRAP
            break
          case 3:
            this.map[trapPos] = Terrain.SECRET_POISON_TRAP
            break
          case 4:
            this.map[trapPos] = Terrain.SECRET_ALARM_TRAP
            break
          case 5:
            this.map[trapPos] = Terrain.SECRET_LIGHTNING_TRAP
            break
          case 6:
            this.map[trapPos] = Terrain.SECRET_GRIPPING_TRAP
            break
          case 7:
            this.map[trapPos] = Terrain.SECRET_SUMMONING_TRAP
            break
        }
      }
    }
  }

  protected nTraps(): number {
    return Dungeon.depth <= 1 ? 0 : Random.IntBetween(1, this.rooms.size + Dungeon.depth)
  }

  /** The region's trap weights, in the order placeTraps switches on. */
  protected trapChances(): number[] {
    const traps = this.region().traps
    return TRAPS.map((kind) => traps[kind] ?? 0)
  }

  protected get minRoomSize(): number {
    return this.region().rooms[0]
  }

  protected get maxRoomSize(): number {
    return this.region().rooms[1]
  }

  /**
   * Recursive binary split into rooms.
   *
   * Note the integer division in the stop test: `minRoomSize * minRoomSize /
   * rect.square()` is 49 divided by an int, so it is 0 for any rect over 49
   * cells and the random term only matters for small ones. As a float it would
   * be a fraction like 0.6 and produce a visibly different layout.
   */
  protected split(rect: Rect): void {
    const w = rect.width()
    const h = rect.height()

    if (w > this.maxRoomSize && h < this.minRoomSize) {
      const vw = Random.IntBetween(rect.left + 3, rect.right - 3)
      this.split(new Rect(rect.left, rect.top, vw, rect.bottom))
      this.split(new Rect(vw, rect.top, rect.right, rect.bottom))
    } else if (h > this.maxRoomSize && w < this.minRoomSize) {
      const vh = Random.IntBetween(rect.top + 3, rect.bottom - 3)
      this.split(new Rect(rect.left, rect.top, rect.right, vh))
      this.split(new Rect(rect.left, vh, rect.right, rect.bottom))
    } else if (
      (Random.Float() <= idiv(this.minRoomSize * this.minRoomSize, rect.square()) &&
        w <= this.maxRoomSize &&
        h <= this.maxRoomSize) ||
      w < this.minRoomSize ||
      h < this.minRoomSize
    ) {
      const room = new Room()
      room.setRect(rect)
      this.rooms.add(room)
    } else {
      if (Random.Float() < (w - 2) / (w + h - 4)) {
        const vw = Random.IntBetween(rect.left + 3, rect.right - 3)
        this.split(new Rect(rect.left, rect.top, vw, rect.bottom))
        this.split(new Rect(vw, rect.top, rect.right, rect.bottom))
      } else {
        const vh = Random.IntBetween(rect.top + 3, rect.bottom - 3)
        this.split(new Rect(rect.left, rect.top, rect.right, vh))
        this.split(new Rect(rect.left, vh, rect.right, rect.bottom))
      }
    }
  }

  protected paint(): void {
    for (const r of this.rooms) {
      if (r.type !== 'NULL') {
        this.placeDoors(r)
        Room.paint(r.type, this, r)
      } else {
        if (this.feeling === 'CHASM' && Random.Int(2) === 0) {
          Painter.fillRect(this, r, Terrain.WALL)
        }
      }
    }

    for (const r of this.rooms) {
      this.paintDoors(r)
    }
  }

  private placeDoors(r: Room): void {
    for (const n of r.connected.keys()) {
      let door = r.connected.get(n) ?? null
      if (door === null) {
        const i = r.intersect(n)
        if (i.width() === 0) {
          door = new Door(i.left, Random.IntBetween(i.top + 1, i.bottom))
        } else {
          door = new Door(Random.IntBetween(i.left + 1, i.right), i.top)
        }

        r.connected.set(n, door)
        n.connected.set(r, door)
      }
    }
  }

  protected paintDoors(r: Room): void {
    for (const n of r.connected.keys()) {
      if (this.joinRooms(r, n)) {
        continue
      }

      const d = r.connected.get(n) as Door
      const door = d.x + d.y * Level.WIDTH

      switch (d.type) {
        case 'EMPTY':
          this.map[door] = Terrain.EMPTY
          break
        case 'TUNNEL':
          this.map[door] = this.tunnelTile()
          break
        case 'REGULAR':
          if (Dungeon.depth <= 1) {
            this.map[door] = Terrain.DOOR
          } else {
            const secret = (Dungeon.depth < 6 ? Random.Int(12 - Dungeon.depth) : Random.Int(6)) === 0
            this.map[door] = secret ? Terrain.SECRET_DOOR : Terrain.DOOR
            if (secret) {
              this.secretDoors++
            }
          }
          break
        case 'UNLOCKED':
          this.map[door] = Terrain.DOOR
          break
        case 'HIDDEN':
          this.map[door] = Terrain.SECRET_DOOR
          this.secretDoors++
          break
        case 'BARRICADE':
          this.map[door] = Random.Int(3) === 0 ? Terrain.BOOKSHELF : Terrain.BARRICADE
          break
        case 'LOCKED':
          this.map[door] = Terrain.LOCKED_DOOR
          break
      }
    }
  }

  /** Merges two adjacent STANDARD rooms into one by knocking out the shared wall. */
  protected joinRooms(r: Room, n: Room): boolean {
    if (r.type !== 'STANDARD' || n.type !== 'STANDARD') {
      return false
    }

    const w = r.intersect(n)
    if (w.left === w.right) {
      if (w.bottom - w.top < 3) {
        return false
      }

      if (w.height() === Math.max(r.height(), n.height())) {
        return false
      }

      if (r.width() + n.width() > this.maxRoomSize) {
        return false
      }

      w.top += 1
      w.bottom -= 0

      w.right++

      Painter.fill(this, w.left, w.top, 1, w.height(), Terrain.EMPTY)
    } else {
      if (w.right - w.left < 3) {
        return false
      }

      if (w.width() === Math.max(r.width(), n.width())) {
        return false
      }

      if (r.height() + n.height() > this.maxRoomSize) {
        return false
      }

      w.left += 1
      w.right -= 0

      w.bottom++

      Painter.fill(this, w.left, w.top, w.width(), 1, Terrain.EMPTY)
    }

    return true
  }

  public override nMobs(): number {
    return 2 + (Dungeon.depth % 5) + Random.Int(3)
  }

  protected override createMobs(): void {
    const nMobs = this.nMobs()
    for (let i = 0; i < nMobs; i++) {
      const mob = Bestiary.mob(Dungeon.depth)
      do {
        mob.pos = this.randomRespawnCell()
      } while (mob.pos === -1)
      this.mobs.add(mob)
      Actor.occupyCell(mob)
    }
  }

  public override randomRespawnCell(): number {
    let count = 0
    let cell = -1

    while (true) {
      if (++count > 10) {
        return -1
      }

      const room = this.randomRoom('STANDARD', 10)
      if (room === null) {
        continue
      }

      cell = room.random()
      if (!Dungeon.visible[cell] && Actor.findChar(cell) === null && Level.passable[cell]) {
        return cell
      }
    }
  }

  public override randomDestination(): number {
    while (true) {
      const room = Random.elementOf(this.rooms)
      if (room === null) {
        continue
      }

      const cell = room.random()
      if (Level.passable[cell]) {
        return cell
      }
    }
  }

  protected override createItems(): void {
    let nItems = 3
    while (Random.Float() < 0.4) {
      nItems++
    }

    for (let i = 0; i < nItems; i++) {
      let type: HeapType
      switch (Random.Int(20)) {
        case 0:
          type = 'SKELETON'
          break
        case 1:
        case 2:
        case 3:
        case 4:
          type = 'CHEST'
          break
        case 5:
          type = Dungeon.depth > 1 ? 'MIMIC' : 'CHEST'
          break
        default:
          type = 'HEAP'
      }
      this.drop(Generator.random(), this.randomDropCell()).type = type
    }

    for (const item of this.itemsToSpawn) {
      let cell = this.randomDropCell()
      if (item instanceof late.ScrollOfUpgrade) {
        while (this.map[cell] === Terrain.FIRE_TRAP || this.map[cell] === Terrain.SECRET_FIRE_TRAP) {
          cell = this.randomDropCell()
        }
      }
      this.drop(item, cell).type = 'HEAP'
    }

    // What the last hero died holding, if he died on this depth. Bones comes
    // through `late`: it reaches Gold and Ring, and Level sits under both.
    const Bones = optionalLate('Bones')
    const item = Bones === null ? null : Bones.get()
    if (item !== null) {
      this.drop(item, this.randomDropCell()).type = 'SKELETON'
    }
  }

  protected randomRoom(type: RoomType, tries: number): Room | null {
    for (let i = 0; i < tries; i++) {
      const room = Random.elementOf(this.rooms) as Room
      if (room.type === type) {
        return room
      }
    }
    return null
  }

  public room(pos: number): Room | null {
    for (const room of this.rooms) {
      if (room.type !== 'NULL' && room.insideCell(pos)) {
        return room
      }
    }

    return null
  }

  protected randomDropCell(): number {
    while (true) {
      const room = this.randomRoom('STANDARD', 1)
      if (room !== null) {
        const pos = room.random()
        if (Level.passable[pos]) {
          return pos
        }
      }
    }
  }

  public override pitCell(): number {
    for (const room of this.rooms) {
      if (room.type === 'PIT') {
        return room.random()
      }
    }

    return super.pitCell()
  }

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put('rooms', this.rooms)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)

    this.rooms = new Set<Room>(bundle.getCollection('rooms') as Room[])
    for (const r of this.rooms) {
      if (r.type === 'WEAK_FLOOR') {
        Level.weakFloorCreated = true
        break
      }
    }
  }
}
