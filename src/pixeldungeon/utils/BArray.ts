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

/**
 * Boolean-array set operations over the level grid — the level keeps several
 * parallel `boolean[Level.LENGTH]` maps (passable, losBlocking, flammable...)
 * and combines them with these.
 *
 * Every method takes a `result` array to fill, allocating one only when passed
 * null, so the per-turn recomputations do not churn the heap.
 */
export class BArray {
  private constructor() {}

  public static and(a: boolean[], b: boolean[], result: boolean[] | null): boolean[] {
    const length = a.length

    if (result === null) {
      result = new Array<boolean>(length)
    }

    for (let i = 0; i < length; i++) {
      result[i] = a[i] && b[i]
    }

    return result
  }

  public static or(a: boolean[], b: boolean[], result: boolean[] | null): boolean[] {
    const length = a.length

    if (result === null) {
      result = new Array<boolean>(length)
    }

    for (let i = 0; i < length; i++) {
      result[i] = a[i] || b[i]
    }

    return result
  }

  public static not(a: boolean[], result: boolean[] | null): boolean[] {
    const length = a.length

    if (result === null) {
      result = new Array<boolean>(length)
    }

    for (let i = 0; i < length; i++) {
      result[i] = !a[i]
    }

    return result
  }

  public static is(a: number[], result: boolean[] | null, v1: number): boolean[] {
    const length = a.length

    if (result === null) {
      result = new Array<boolean>(length)
    }

    for (let i = 0; i < length; i++) {
      result[i] = a[i] === v1
    }

    return result
  }

  public static isOneOf(a: number[], result: boolean[] | null, ...v: number[]): boolean[] {
    const length = a.length
    const nv = v.length

    if (result === null) {
      result = new Array<boolean>(length)
    }

    for (let i = 0; i < length; i++) {
      result[i] = false
      for (let j = 0; j < nv; j++) {
        if (a[i] === v[j]) {
          result[i] = true
          break
        }
      }
    }

    return result
  }

  public static isNot(a: number[], result: boolean[] | null, v1: number): boolean[] {
    const length = a.length

    if (result === null) {
      result = new Array<boolean>(length)
    }

    for (let i = 0; i < length; i++) {
      result[i] = a[i] !== v1
    }

    return result
  }

  public static isNotOneOf(a: number[], result: boolean[] | null, ...v: number[]): boolean[] {
    const length = a.length
    const nv = v.length

    if (result === null) {
      result = new Array<boolean>(length)
    }

    for (let i = 0; i < length; i++) {
      result[i] = true
      for (let j = 0; j < nv; j++) {
        if (a[i] === v[j]) {
          result[i] = false
          break
        }
      }
    }

    return result
  }
}
