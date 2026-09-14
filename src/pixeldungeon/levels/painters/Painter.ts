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

import type { Point } from '@/watabou/utils/Point'
import type { Rect } from '@/watabou/utils/Rect'
import { Point as PointClass } from '@/watabou/utils/Point'
import { Level } from '../Level'
import type { Room } from '../Room'

/**
 * Static helpers that write terrain into a level's map. Each room type has a
 * subclass whose static `paint( level, room )` decorates it.
 *
 * Upstream overloads `set` three ways and `fill` four ways by parameter type;
 * TypeScript cannot resolve those at runtime, so the variants are suffixed.
 */
export class Painter {
  protected constructor() {}

  public static set(level: Level, cell: number, value: number): void {
    level.map[cell] = value
  }

  public static setXY(level: Level, x: number, y: number, value: number): void {
    Painter.set(level, x + y * Level.WIDTH, value)
  }

  public static setPoint(level: Level, p: Point, value: number): void {
    Painter.setXY(level, p.x, p.y, value)
  }

  public static fill(level: Level, x: number, y: number, w: number, h: number, value: number): void {
    const width = Level.WIDTH

    let pos = y * width + x
    for (let i = y; i < y + h; i++, pos += width) {
      level.map.fill(value, pos, pos + w)
    }
  }

  /** Upstream `fill( Level, Rect, int )`. Rects here are inclusive, hence the + 1. */
  public static fillRect(level: Level, rect: Rect, value: number): void {
    Painter.fill(level, rect.left, rect.top, rect.width() + 1, rect.height() + 1, value)
  }

  /** Upstream `fill( Level, Rect, int m, int value )`: inset by `m` on every side. */
  public static fillInset(level: Level, rect: Rect, m: number, value: number): void {
    Painter.fill(
      level,
      rect.left + m,
      rect.top + m,
      rect.width() + 1 - m * 2,
      rect.height() + 1 - m * 2,
      value,
    )
  }

  /** Upstream `fill( Level, Rect, int l, int t, int r, int b, int value )`. */
  public static fillMargins(
    level: Level,
    rect: Rect,
    l: number,
    t: number,
    r: number,
    b: number,
    value: number,
  ): void {
    Painter.fill(
      level,
      rect.left + l,
      rect.top + t,
      rect.width() + 1 - (l + r),
      rect.height() + 1 - (t + b),
      value,
    )
  }

  /** Draws `n` cells inward from a door on the room's edge; -1 walks without painting. */
  public static drawInside(level: Level, room: Room, from: Point, n: number, value: number): Point {
    const step = new PointClass()
    if (from.x === room.left) {
      step.set(+1, 0)
    } else if (from.x === room.right) {
      step.set(-1, 0)
    } else if (from.y === room.top) {
      step.set(0, +1)
    } else if (from.y === room.bottom) {
      step.set(0, -1)
    }

    const p = PointClass.from(from).offsetPoint(step)
    for (let i = 0; i < n; i++) {
      if (value !== -1) {
        Painter.setPoint(level, p, value)
      }
      p.offsetPoint(step)
    }

    return p
  }
}
