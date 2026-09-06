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
import { Point } from './Point'

export class PointF {
  public static readonly PI = 3.1415926
  public static readonly PI2 = PointF.PI * 2
  public static readonly G2R = PointF.PI / 180

  public x = 0
  public y = 0

  constructor(x = 0, y = 0) {
    this.x = x
    this.y = y
  }

  public static from(p: PointF | Point): PointF {
    return new PointF(p.x, p.y)
  }

  public clone(): PointF {
    return new PointF(this.x, this.y)
  }

  public scale(f: number): PointF {
    this.x *= f
    this.y *= f
    return this
  }

  public invScale(f: number): PointF {
    this.x /= f
    this.y /= f
    return this
  }

  public set(x: number, y: number): PointF {
    this.x = x
    this.y = y
    return this
  }

  public setPoint(p: PointF | Point): PointF {
    this.x = p.x
    this.y = p.y
    return this
  }

  public setBoth(v: number): PointF {
    this.x = v
    this.y = v
    return this
  }

  public polar(a: number, l: number): PointF {
    this.x = l * Math.cos(a)
    this.y = l * Math.sin(a)
    return this
  }

  public offset(dx: number, dy: number): PointF {
    this.x += dx
    this.y += dy
    return this
  }

  public offsetPoint(p: PointF): PointF {
    this.x += p.x
    this.y += p.y
    return this
  }

  public negate(): PointF {
    this.x = -this.x
    this.y = -this.y
    return this
  }

  public normalize(): PointF {
    const l = this.length()
    this.x /= l
    this.y /= l
    return this
  }

  public floor(): Point {
    // An `(int)` cast upstream: truncation toward zero, not Math.floor.
    return new Point(toInt(this.x), toInt(this.y))
  }

  public length(): number {
    return Math.sqrt(this.x * this.x + this.y * this.y)
  }

  public static sum(a: PointF, b: PointF): PointF {
    return new PointF(a.x + b.x, a.y + b.y)
  }

  public static diff(a: PointF, b: PointF): PointF {
    return new PointF(a.x - b.x, a.y - b.y)
  }

  public static inter(a: PointF, b: PointF, d: number): PointF {
    return new PointF(a.x + (b.x - a.x) * d, a.y + (b.y - a.y) * d)
  }

  public static distance(a: PointF, b: PointF): number {
    const dx = a.x - b.x
    const dy = a.y - b.y
    return Math.sqrt(dx * dx + dy * dy)
  }

  public static angle(start: PointF, end: PointF): number {
    return Math.atan2(end.y - start.y, end.x - start.x)
  }

  public toString(): string {
    return `${this.x}, ${this.y}`
  }
}
