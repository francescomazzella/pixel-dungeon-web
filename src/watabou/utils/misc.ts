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

/**
 * The one-liner members of `com.watabou.utils` — Callback, ColorMath, GameMath,
 * Graph and SystemTime — kept together rather than as five near-empty modules.
 */

import { VisualRandom } from './VisualRandom'
import { INT_MAX, toInt } from '@/java/lang'

/** `com.watabou.utils.Callback` */
export interface Callback {
  call(): void
}

/** `com.watabou.utils.SystemTime` */
export class SystemTime {
  private constructor() {}

  public static now = 0

  public static tick(): void {
    SystemTime.now = Date.now()
  }
}

/** `com.watabou.utils.ColorMath` */
export class ColorMath {
  private constructor() {}

  public static interpolate(A: number, B: number, p: number): number {
    if (p <= 0) {
      return A
    } else if (p >= 1) {
      return B
    }

    const ra = A >> 16
    const ga = (A >> 8) & 0xff
    const ba = A & 0xff

    const rb = B >> 16
    const gb = (B >> 8) & 0xff
    const bb = B & 0xff

    const p1 = 1 - p

    const r = toInt(p1 * ra + p * rb)
    const g = toInt(p1 * ga + p * gb)
    const b = toInt(p1 * ba + p * bb)

    return (r << 16) + (g << 8) + b
  }

  public static interpolateMany(p: number, ...colors: number[]): number {
    if (p <= 0) {
      return colors[0]
    } else if (p >= 1) {
      return colors[colors.length - 1]
    }
    // Upstream computes the segment from colors.length rather than length - 1,
    // which can index past the end for p close to 1; clamped here so the port
    // degrades to the last colour instead of producing NaN.
    const segment = Math.min(toInt(colors.length * p), colors.length - 2)
    return ColorMath.interpolate(colors[segment], colors[segment + 1], (p * (colors.length - 1)) % 1)
  }

  public static random(a: number, b: number): number {
    // Web addition (PORTING.md, "Replays"): a colour is only seen, so not the game's dice.
    return ColorMath.interpolate(a, b, VisualRandom.Float())
  }
}

/** `com.watabou.utils.GameMath` */
export class GameMath {
  private constructor() {}

  public static speed(speed: number, acc: number, elapsed: number): number {
    if (acc !== 0) {
      speed += acc * elapsed
    }
    return speed
  }

  public static gate(min: number, value: number, max: number): number {
    if (value < min) {
      return min
    } else if (value > max) {
      return max
    } else {
      return value
    }
  }
}

/**
 * `com.watabou.utils.Graph.Node` — implemented by level rooms.
 *
 * Upstream's accessors are `distance()` / `distance( int )` and `price()` /
 * `price( int )`, which collide with Room's `distance` and `price` fields. Per
 * this port's convention the fields keep the bare names and the accessors take
 * a get/set prefix.
 */
export interface GraphNode {
  getDistance(): number
  setDistance(value: number): void

  getPrice(): number
  setPrice(value: number): void

  edges(): Iterable<GraphNode>
}

/** `com.watabou.utils.Graph` — Dijkstra over the room graph during level layout. */
export class Graph {
  private constructor() {}

  public static setPrice<T extends GraphNode>(nodes: Iterable<T>, value: number): void {
    for (const node of nodes) {
      node.setPrice(value)
    }
  }

  public static buildDistanceMap<T extends GraphNode>(nodes: Iterable<T>, focus: GraphNode): void {
    for (const node of nodes) {
      node.setDistance(INT_MAX)
    }

    const queue: GraphNode[] = []

    focus.setDistance(0)
    queue.push(focus)

    while (queue.length > 0) {
      const node = queue.shift() as GraphNode
      const distance = node.getDistance()
      const price = node.getPrice()

      for (const edge of node.edges()) {
        if (edge.getDistance() > distance + price) {
          queue.push(edge)
          edge.setDistance(distance + price)
        }
      }
    }
  }

  public static buildPath<T extends GraphNode>(from: T, to: T): T[] | null {
    const path: T[] = []

    let room: T = from
    while (room !== to) {
      let min = room.getDistance()
      let next: T | null = null

      for (const edge of room.edges()) {
        const distance = edge.getDistance()
        if (distance < min) {
          min = distance
          next = edge as T
        }
      }

      if (next === null) {
        return null
      }

      path.push(next)
      room = next
    }

    return path
  }
}
