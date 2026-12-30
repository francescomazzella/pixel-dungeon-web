/*
 * Pixel Dungeon Web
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

import { toInt } from '@/java/lang'

/**
 * Randomness for what is only seen -- particles, sparks, a camera's shake,
 * the stars over the surface -- drawn from `Math.random`, never from the
 * game's own streams. Visuals draw a frame at a time, so drawing from the
 * game's stream would tie the game's dice to the frame rate, and to what a
 * loaded save shows; apart, a seeded run plays the same (replays).
 *
 * Web addition (PORTING.md, "Replays"). The same methods as `Random`, with
 * the same results for the same draws.
 */
export class VisualRandom {
  public static Float(): number {
    return Math.random()
  }

  public static FloatMax(max: number): number {
    return Math.random() * max
  }

  public static FloatRange(min: number, max: number): number {
    return min + Math.random() * (max - min)
  }

  public static Int(max: number): number {
    return max > 0 ? toInt(Math.random() * max) : 0
  }

  public static IntBetween(min: number, max: number): number {
    return min + toInt(Math.random() * (max - min))
  }

  public static IntRange(min: number, max: number): number {
    return min + toInt(Math.random() * (max - min + 1))
  }
}
