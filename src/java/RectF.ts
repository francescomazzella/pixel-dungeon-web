/*
 * Pixel Dungeon Web
 * Copyright (C) 2012-2015 Oleg Dolya
 * Copyright (C) 2026 Pixel Dungeon Web contributors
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

/**
 * `android.graphics.RectF`, used throughout the engine to hold UV rectangles.
 *
 * Distinct from `com.watabou.utils.Rect`, which is integer-valued and used for
 * level geometry — both exist upstream and both are needed here.
 */
export class RectF {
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

  public static from(r: RectF): RectF {
    return new RectF(r.left, r.top, r.right, r.bottom)
  }

  public width(): number {
    return this.right - this.left
  }

  public height(): number {
    return this.bottom - this.top
  }

  public set(left: number, top: number, right: number, bottom: number): RectF {
    this.left = left
    this.top = top
    this.right = right
    this.bottom = bottom
    return this
  }

  public setRect(r: RectF): RectF {
    return this.set(r.left, r.top, r.right, r.bottom)
  }

  public offset(dx: number, dy: number): void {
    this.left += dx
    this.top += dy
    this.right += dx
    this.bottom += dy
  }
}
