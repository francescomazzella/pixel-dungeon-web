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

/**
 * What reaches the game from outside, as data: a pointer down, moved or up,
 * every pointer lifted, a key, the wheel, the screen's new size.
 */
export type InputEvent =
  | ['d', number, number, number]
  | ['m', number, number, number]
  | ['u', number]
  | ['x']
  | ['k', number, 0 | 1]
  | ['w', number, number, number, number, 0 | 1, 0 | 1]
  | ['s', number, number, number]
  | ['p']

/**
 * The game in lockstep: frames of a fixed length, counted, with what comes
 * from outside held for the start of the next one. The same events at the
 * same frames, from the same start, play the same game -- what a replay
 * records and plays back.
 *
 * Web addition (PORTING.md, "Replays"). Upstream steps by the time each
 * frame took, and Android delivers its touches at the start of a step, as
 * here.
 */
export class Lockstep {
  /** A frame's length, in ms: 60 a second. */
  public static readonly STEP_MS = 1000 / 60
  /** At most this many frames are caught up on at once (after a stall). */
  public static readonly MAX_CATCH_UP = 4

  /** Frames run since the page started. */
  public static frame = 0

  /** While a replay plays, the page's own input goes nowhere. */
  public static replaying = false

  /** While a replay plays: the events of a frame, from the recording. */
  public static source: ((frame: number) => readonly InputEvent[]) | null = null

  /** Frames to a frame's length: 1, or more for a replay played fast. */
  public static speed = 1

  /** Told of each event as it is applied, with its frame (the recorder). */
  public static recorder: ((frame: number, e: InputEvent) => void) | null = null

  private static queue: InputEvent[] = []

  /** From the page: kept for the start of the next frame. */
  public static push(e: InputEvent): void {
    if (!Lockstep.replaying) {
      Lockstep.queue.push(e)
    }
  }

  /**
   * At the start of a frame: the events since the last, in order, a
   * pointer's moves within the frame taken as its last (as Android batches
   * them).
   */
  public static take(): InputEvent[] {
    const q = Lockstep.queue
    Lockstep.queue = []
    // A move gives way to the next event of its pointer, if that is a move too.
    const pointer = (e: InputEvent): number | null =>
      e[0] === 'd' || e[0] === 'm' || e[0] === 'u' ? e[1] : null
    return q.filter((e, i) => {
      if (e[0] !== 'm') {
        return true
      }
      const next = q.slice(i + 1).find((f) => pointer(f) === e[1] || f[0] === 'x')
      return next === undefined || next[0] !== 'm'
    })
  }

  /**
   * Something that happened between frames, and was acted on then (the page
   * hidden: the game saved, which moves actors' clocks): told to the
   * recorder as at the start of the next frame, where a replay does it.
   */
  public static mark(e: InputEvent): void {
    Lockstep.recorder?.(Lockstep.frame, e)
  }

  /** Applies `e` through `apply`, telling the recorder. */
  public static apply(e: InputEvent, apply: (e: InputEvent) => void): void {
    Lockstep.recorder?.(Lockstep.frame, e)
    apply(e)
  }

  /** The frame's events: the page's, or the recording's while a replay plays. */
  public static eventsNow(): readonly InputEvent[] {
    if (Lockstep.replaying) {
      Lockstep.queue = []
      return Lockstep.source?.(Lockstep.frame) ?? []
    }
    return Lockstep.take()
  }

  /** Tests only. */
  public static resetForTests(): void {
    Lockstep.frame = 0
    Lockstep.speed = 1
    Lockstep.source = null
    Lockstep.replaying = false
    Lockstep.recorder = null
    Lockstep.queue = []
  }
}
