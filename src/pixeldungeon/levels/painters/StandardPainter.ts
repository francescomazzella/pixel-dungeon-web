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
import { idiv } from '@/java/lang'
import { skipped } from '@/java/notPorted'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Level } from '../Level'
import type { Room } from '../Room'
import { Terrain } from '../Terrain'
import { Painter } from './Painter'

/**
 * An ordinary room. One in five gets a decoration — graveyard, burned floor,
 * grass stripes, a study, a bridge or a fissure — when it is large enough.
 *
 * The `switch` below deliberately falls through twice, as upstream does: on a
 * GRASS level case 0 becomes a burned room, and on a WATER level case 4 becomes
 * a fissure.
 */
export class StandardPainter extends Painter {
  public static paint(level: Level, room: Room): void {
    Painter.fillRect(level, room, Terrain.WALL)
    for (const door of room.doors()) {
      door.setType('REGULAR')
    }

    if (!Dungeon.bossLevel() && Random.Int(5) === 0) {
      switch (Random.Int(6)) {
        case 0:
          if (level.feeling !== 'GRASS') {
            if (Math.min(room.width(), room.height()) >= 4 && Math.max(room.width(), room.height()) >= 6) {
              StandardPainter.paintGraveyard(level, room)
              return
            }
            break
          } else {
            // Burned room
          }
        // falls through
        case 1:
          if (Dungeon.depth > 1) {
            StandardPainter.paintBurned(level, room)
            return
          }
          break
        case 2:
          if (Math.max(room.width(), room.height()) >= 4) {
            StandardPainter.paintStriped(level, room)
            return
          }
          break
        case 3:
          if (room.width() >= 6 && room.height() >= 6) {
            StandardPainter.paintStudy(level, room)
            return
          }
          break
        case 4:
          if (level.feeling !== 'WATER') {
            if (room.connected.size === 2 && room.width() >= 4 && room.height() >= 4) {
              StandardPainter.paintBridge(level, room)
              return
            }
            break
          } else {
            // Fissure
          }
        // falls through
        case 5:
          if (
            !Dungeon.bossLevel() &&
            !Dungeon.bossLevelAt(Dungeon.depth + 1) &&
            Math.min(room.width(), room.height()) >= 5
          ) {
            StandardPainter.paintFissure(level, room)
            return
          }
          break
      }
    }

    Painter.fillInset(level, room, 1, Terrain.EMPTY)
  }

  private static paintBurned(level: Level, room: Room): void {
    for (let i = room.top + 1; i < room.bottom; i++) {
      for (let j = room.left + 1; j < room.right; j++) {
        let t = Terrain.EMBERS
        switch (Random.Int(5)) {
          case 0:
            t = Terrain.EMPTY
            break
          case 1:
            t = Terrain.FIRE_TRAP
            break
          case 2:
            t = Terrain.SECRET_FIRE_TRAP
            break
          case 3:
            t = Terrain.INACTIVE_TRAP
            break
        }
        level.map[i * Level.WIDTH + j] = t
      }
    }
  }

  private static paintGraveyard(level: Level, room: Room): void {
    Painter.fill(level, room.left + 1, room.top + 1, room.width() - 1, room.height() - 1, Terrain.GRASS)

    const w = room.width() - 1
    const h = room.height() - 1
    const nGraves = idiv(Math.max(w, h), 2)

    const index = Random.Int(nGraves)

    const shift = Random.Int(2)
    for (let i = 0; i < nGraves; i++) {
      const pos =
        w > h
          ? room.left + 1 + shift + i * 2 + (room.top + 2 + Random.Int(h - 2)) * Level.WIDTH
          : room.left + 2 + Random.Int(w - 2) + (room.top + 1 + shift + i * 2) * Level.WIDTH
      // Upstream drops a tomb here: Generator.random() at `index`, Gold elsewhere.
      void pos
      void index
      skipped('StandardPainter.paintGraveyard tomb drops')
    }
  }

  private static paintStriped(level: Level, room: Room): void {
    Painter.fill(level, room.left + 1, room.top + 1, room.width() - 1, room.height() - 1, Terrain.EMPTY_SP)

    if (room.width() > room.height()) {
      for (let i = room.left + 2; i < room.right; i += 2) {
        Painter.fill(level, i, room.top + 1, 1, room.height() - 1, Terrain.HIGH_GRASS)
      }
    } else {
      for (let i = room.top + 2; i < room.bottom; i += 2) {
        Painter.fill(level, room.left + 1, i, room.width() - 1, 1, Terrain.HIGH_GRASS)
      }
    }
  }

  private static paintStudy(level: Level, room: Room): void {
    Painter.fill(level, room.left + 1, room.top + 1, room.width() - 1, room.height() - 1, Terrain.BOOKSHELF)
    Painter.fill(level, room.left + 2, room.top + 2, room.width() - 3, room.height() - 3, Terrain.EMPTY_SP)

    for (const door of room.doors()) {
      if (door.x === room.left) {
        Painter.setXY(level, door.x + 1, door.y, Terrain.EMPTY)
      } else if (door.x === room.right) {
        Painter.setXY(level, door.x - 1, door.y, Terrain.EMPTY)
      } else if (door.y === room.top) {
        Painter.setXY(level, door.x, door.y + 1, Terrain.EMPTY)
      } else if (door.y === room.bottom) {
        Painter.setXY(level, door.x, door.y - 1, Terrain.EMPTY)
      }
    }

    Painter.setPoint(level, room.center(), Terrain.PEDESTAL)
  }

  private static paintBridge(level: Level, room: Room): void {
    Painter.fill(
      level,
      room.left + 1,
      room.top + 1,
      room.width() - 1,
      room.height() - 1,
      !Dungeon.bossLevel() && !Dungeon.bossLevelAt(Dungeon.depth + 1) && Random.Int(3) === 0
        ? Terrain.CHASM
        : Terrain.WATER,
    )

    const [door1, door2] = room.doors()

    if (
      (door1.x === room.left && door2.x === room.right) ||
      (door1.x === room.right && door2.x === room.left)
    ) {
      const s = idiv(room.width(), 2)

      Painter.drawInside(level, room, door1, s, Terrain.EMPTY_SP)
      Painter.drawInside(level, room, door2, s, Terrain.EMPTY_SP)
      Painter.fill(
        level,
        room.center().x,
        Math.min(door1.y, door2.y),
        1,
        Math.abs(door1.y - door2.y) + 1,
        Terrain.EMPTY_SP,
      )
    } else if (
      (door1.y === room.top && door2.y === room.bottom) ||
      (door1.y === room.bottom && door2.y === room.top)
    ) {
      const s = idiv(room.height(), 2)

      Painter.drawInside(level, room, door1, s, Terrain.EMPTY_SP)
      Painter.drawInside(level, room, door2, s, Terrain.EMPTY_SP)
      Painter.fill(
        level,
        Math.min(door1.x, door2.x),
        room.center().y,
        Math.abs(door1.x - door2.x) + 1,
        1,
        Terrain.EMPTY_SP,
      )
    } else if (door1.x === door2.x) {
      Painter.fill(
        level,
        door1.x === room.left ? room.left + 1 : room.right - 1,
        Math.min(door1.y, door2.y),
        1,
        Math.abs(door1.y - door2.y) + 1,
        Terrain.EMPTY_SP,
      )
    } else if (door1.y === door2.y) {
      Painter.fill(
        level,
        Math.min(door1.x, door2.x),
        door1.y === room.top ? room.top + 1 : room.bottom - 1,
        Math.abs(door1.x - door2.x) + 1,
        1,
        Terrain.EMPTY_SP,
      )
    } else if (door1.y === room.top || door1.y === room.bottom) {
      Painter.drawInside(level, room, door1, Math.abs(door1.y - door2.y), Terrain.EMPTY_SP)
      Painter.drawInside(level, room, door2, Math.abs(door1.x - door2.x), Terrain.EMPTY_SP)
    } else if (door1.x === room.left || door1.x === room.right) {
      Painter.drawInside(level, room, door1, Math.abs(door1.x - door2.x), Terrain.EMPTY_SP)
      Painter.drawInside(level, room, door2, Math.abs(door1.y - door2.y), Terrain.EMPTY_SP)
    }
  }

  private static paintFissure(level: Level, room: Room): void {
    Painter.fill(level, room.left + 1, room.top + 1, room.width() - 1, room.height() - 1, Terrain.EMPTY)

    for (let i = room.top + 2; i < room.bottom - 1; i++) {
      for (let j = room.left + 2; j < room.right - 1; j++) {
        const v = Math.min(i - room.top, room.bottom - i)
        const h = Math.min(j - room.left, room.right - j)
        if (Math.min(v, h) > 2 || Random.Int(2) === 0) {
          Painter.setXY(level, j, i, Terrain.CHASM)
        }
      }
    }
  }
}
