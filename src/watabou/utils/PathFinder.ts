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

import { INT_MAX, toInt } from '@/java/lang'

/** Upstream this is `PathFinder.Path extends LinkedList<Integer>`. */
export class Path extends Array<number> {
  public removeFirst(): number | undefined {
    return this.shift()
  }

  public removeLast(): number | undefined {
    return this.pop()
  }

  public getFirst(): number {
    return this[0]
  }

  public getLast(): number {
    return this[this.length - 1]
  }
}

/**
 * Breadth-first flood fill over the level grid.
 *
 * Cells are addressed by a single index (`y * width + x`); `dir` holds the eight
 * neighbour offsets. Every level in Pixel Dungeon is ringed by impassable wall,
 * which is what keeps neighbour lookups from running off the ends of the arrays.
 */
export class PathFinder {
  private constructor() {}

  public static distance: Int32Array = new Int32Array(0)

  private static goals: Uint8Array = new Uint8Array(0)
  private static queue: Int32Array = new Int32Array(0)

  private static size = 0

  private static dir: Int32Array = new Int32Array(0)

  public static setMapSize(width: number, height: number): void {
    const size = width * height

    if (PathFinder.size !== size) {
      PathFinder.size = size
      PathFinder.distance = new Int32Array(size)
      PathFinder.goals = new Uint8Array(size)
      PathFinder.queue = new Int32Array(size)

      PathFinder.dir = Int32Array.from([
        -1,
        +1,
        -width,
        +width,
        -width - 1,
        -width + 1,
        +width - 1,
        +width + 1,
      ])
    }
  }

  public static find(from: number, to: number, passable: boolean[]): Path | null {
    if (!PathFinder.buildDistanceMapTo(from, to, passable)) {
      return null
    }

    const { distance, dir } = PathFinder
    const result = new Path()
    let s = from

    // From the starting position we are moving downwards,
    // until we reach the ending point
    do {
      let minD = distance[s]
      let mins = s

      for (let i = 0; i < dir.length; i++) {
        const n = s + dir[i]

        const thisD = distance[n]
        if (thisD < minD) {
          minD = thisD
          mins = n
        }
      }
      s = mins
      result.push(s)
    } while (s !== to)

    return result
  }

  public static getStep(from: number, to: number, passable: boolean[]): number {
    if (!PathFinder.buildDistanceMapTo(from, to, passable)) {
      return -1
    }

    const { distance, dir } = PathFinder

    // From the starting position we are making one step downwards
    let minD = distance[from]
    let best = from

    for (let i = 0; i < dir.length; i++) {
      const step = from + dir[i]
      const stepD = distance[step]
      if (stepD < minD) {
        minD = stepD
        best = step
      }
    }

    return best
  }

  public static getStepBack(cur: number, from: number, passable: boolean[]): number {
    const { goals, dir } = PathFinder

    const d = PathFinder.buildEscapeDistanceMap(cur, from, 2, passable)
    for (let i = 0; i < PathFinder.size; i++) {
      goals[i] = PathFinder.distance[i] === d ? 1 : 0
    }
    if (!PathFinder.buildDistanceMapToGoals(cur, goals, passable)) {
      return -1
    }

    const { distance } = PathFinder
    const s = cur

    // From the starting position we are making one step downwards
    let minD = distance[s]
    let mins = s

    for (let i = 0; i < dir.length; i++) {
      const n = s + dir[i]
      const thisD = distance[n]

      if (thisD < minD) {
        minD = thisD
        mins = n
      }
    }

    return mins
  }

  private static buildDistanceMapTo(from: number, to: number, passable: boolean[]): boolean {
    if (from === to) {
      return false
    }

    const { distance, queue, dir, size } = PathFinder
    distance.fill(INT_MAX)

    let pathFound = false

    let head = 0
    let tail = 0

    // Add to queue
    queue[tail++] = to
    distance[to] = 0

    while (head < tail) {
      // Remove from queue
      const step = queue[head++]
      if (step === from) {
        pathFound = true
        break
      }
      const nextDistance = distance[step] + 1

      for (let i = 0; i < dir.length; i++) {
        const n = step + dir[i]
        if (n === from || (n >= 0 && n < size && passable[n] && distance[n] > nextDistance)) {
          // Add to queue
          queue[tail++] = n
          distance[n] = nextDistance
        }
      }
    }

    return pathFound
  }

  public static buildDistanceMap(to: number, passable: boolean[], limit: number): void {
    const { distance, queue, dir, size } = PathFinder
    distance.fill(INT_MAX)

    let head = 0
    let tail = 0

    // Add to queue
    queue[tail++] = to
    distance[to] = 0

    while (head < tail) {
      // Remove from queue
      const step = queue[head++]

      const nextDistance = distance[step] + 1
      if (nextDistance > limit) {
        return
      }

      for (let i = 0; i < dir.length; i++) {
        const n = step + dir[i]
        if (n >= 0 && n < size && passable[n] && distance[n] > nextDistance) {
          // Add to queue
          queue[tail++] = n
          distance[n] = nextDistance
        }
      }
    }
  }

  private static buildDistanceMapToGoals(from: number, to: Uint8Array, passable: boolean[]): boolean {
    if (to[from]) {
      return false
    }

    const { distance, queue, dir, size } = PathFinder
    distance.fill(INT_MAX)

    let pathFound = false

    let head = 0
    let tail = 0

    // Add to queue
    for (let i = 0; i < size; i++) {
      if (to[i]) {
        queue[tail++] = i
        distance[i] = 0
      }
    }

    while (head < tail) {
      // Remove from queue
      const step = queue[head++]
      if (step === from) {
        pathFound = true
        break
      }
      const nextDistance = distance[step] + 1

      for (let i = 0; i < dir.length; i++) {
        const n = step + dir[i]
        if (n === from || (n >= 0 && n < size && passable[n] && distance[n] > nextDistance)) {
          // Add to queue
          queue[tail++] = n
          distance[n] = nextDistance
        }
      }
    }

    return pathFound
  }

  private static buildEscapeDistanceMap(
    cur: number,
    from: number,
    factor: number,
    passable: boolean[],
  ): number {
    const { distance, queue, dir, size } = PathFinder
    distance.fill(INT_MAX)

    let destDist = INT_MAX

    let head = 0
    let tail = 0

    // Add to queue
    queue[tail++] = from
    distance[from] = 0

    let dist = 0

    while (head < tail) {
      // Remove from queue
      const step = queue[head++]
      dist = distance[step]

      if (dist > destDist) {
        return destDist
      }

      if (step === cur) {
        destDist = toInt(dist * factor) + 1
      }

      const nextDistance = dist + 1

      for (let i = 0; i < dir.length; i++) {
        const n = step + dir[i]
        if (n >= 0 && n < size && passable[n] && distance[n] > nextDistance) {
          // Add to queue
          queue[tail++] = n
          distance[n] = nextDistance
        }
      }
    }

    return dist
  }
}
