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

import type { Point } from './Point'

export class Rect {
  public left: number
  public top: number
  public right: number
  public bottom: number

  constructor(left = 0, top = 0, right = 0, bottom = 0) {
    this.left = left
    this.top = top
    this.right = right
    this.bottom = bottom
  }

  public static from(rect: Rect): Rect {
    return new Rect(rect.left, rect.top, rect.right, rect.bottom)
  }

  public width(): number {
    return this.right - this.left
  }

  public height(): number {
    return this.bottom - this.top
  }

  public square(): number {
    return (this.right - this.left) * (this.bottom - this.top)
  }

  public set(left: number, top: number, right: number, bottom: number): Rect {
    this.left = left
    this.top = top
    this.right = right
    this.bottom = bottom
    return this
  }

  public setRect(rect: Rect): Rect {
    return this.set(rect.left, rect.top, rect.right, rect.bottom)
  }

  public isEmpty(): boolean {
    return this.right <= this.left || this.bottom <= this.top
  }

  public setEmpty(): Rect {
    this.left = this.right = this.top = this.bottom = 0
    return this
  }

  public intersect(other: Rect): Rect {
    const result = new Rect()
    result.left = Math.max(this.left, other.left)
    result.right = Math.min(this.right, other.right)
    result.top = Math.max(this.top, other.top)
    result.bottom = Math.min(this.bottom, other.bottom)
    return result
  }

  public union(x: number, y: number): Rect {
    if (this.isEmpty()) {
      return this.set(x, y, x + 1, y + 1)
    }
    if (x < this.left) {
      this.left = x
    } else if (x >= this.right) {
      this.right = x + 1
    }
    if (y < this.top) {
      this.top = y
    } else if (y >= this.bottom) {
      this.bottom = y + 1
    }
    return this
  }

  public unionPoint(p: Point): Rect {
    return this.union(p.x, p.y)
  }

  public inside(p: Point): boolean {
    return p.x >= this.left && p.x < this.right && p.y >= this.top && p.y < this.bottom
  }

  public shrink(d = 1): Rect {
    return new Rect(this.left + d, this.top + d, this.right - d, this.bottom - d)
  }
}
