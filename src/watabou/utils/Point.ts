/*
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

import { toInt } from '@/java/lang'

export class Point {
  public x = 0
  public y = 0

  constructor(x = 0, y = 0) {
    this.x = x
    this.y = y
  }

  public static from(p: Point): Point {
    return new Point(p.x, p.y)
  }

  public set(x: number, y: number): Point {
    this.x = x
    this.y = y
    return this
  }

  public setPoint(p: Point): Point {
    this.x = p.x
    this.y = p.y
    return this
  }

  public clone(): Point {
    return new Point(this.x, this.y)
  }

  public scale(f: number): Point {
    // x and y are ints upstream, so the multiplication truncates.
    this.x = toInt(this.x * f)
    this.y = toInt(this.y * f)
    return this
  }

  public offset(dx: number, dy: number): Point {
    this.x += dx
    this.y += dy
    return this
  }

  public offsetPoint(d: Point): Point {
    this.x += d.x
    this.y += d.y
    return this
  }

  public equals(obj: unknown): boolean {
    return obj instanceof Point && obj.x === this.x && obj.y === this.y
  }
}
