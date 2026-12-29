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

import { assetPath } from '@/java/assets'
import { audioContext, canPlayNow, resumeAudio, suspendAudio } from './context'

/**
 * Sound effects.
 *
 * Upstream is a Java enum singleton over Android's `SoundPool`; here it is a
 * singleton class over Web Audio, so call sites keep writing
 * `Sample.INSTANCE.play( ... )`.
 *
 * `load` is asynchronous in both: SoundPool decodes on a worker thread, and the
 * game never waits for it. A `play` for a sample that has not finished loading
 * is dropped and returns -1, exactly as upstream does when the id is not yet in
 * its map.
 */
export class Sample {
  public static readonly INSTANCE = new Sample()

  public static readonly MAX_STREAMS = 8

  protected buffers = new Map<string, AudioBuffer>()

  /** In-flight decodes, so a repeated load does not refetch. */
  private loading = new Map<string, Promise<void>>()

  private streams: AudioBufferSourceNode[] = []
  private nextStreamId = 1

  private enabled = true

  private constructor() {}

  public reset(): void {
    for (const source of this.streams.splice(0)) {
      try {
        source.stop()
      } catch {
        // Already ended.
      }
    }

    this.buffers.clear()
    this.loading.clear()
  }

  public pause(): void {
    suspendAudio()
  }

  public resume(): void {
    resumeAudio()
  }

  public load(...assets: string[]): void {
    if (typeof window === 'undefined') {
      // Headless (tests): there is nothing to fetch from or play to.
      return
    }
    for (const asset of assets) {
      if (this.buffers.has(asset) || this.loading.has(asset)) {
        continue
      }

      const task = (async (): Promise<void> => {
        try {
          const response = await fetch(assetPath(asset))
          if (!response.ok) {
            throw new Error(`${response.status} ${response.statusText}`)
          }
          const bytes = await response.arrayBuffer()
          const buffer = await audioContext().decodeAudioData(bytes)
          this.buffers.set(asset, buffer)
        } catch (e) {
          // Upstream also swallows load failures and simply never plays the sample.
          console.warn(`Sample: failed to load "${asset}"`, e)
        } finally {
          this.loading.delete(asset)
        }
      })()

      this.loading.set(asset, task)
    }
  }

  public unload(src: string): void {
    this.buffers.delete(src)
  }

  public play(id: string, leftVolume = 1, rightVolume = 1, rate = 1): number {
    if (!this.enabled) {
      return -1
    }

    const buffer = this.buffers.get(id)
    if (buffer === undefined) {
      return -1
    }

    // Before any gesture, or with the game in the background, a source would
    // wait on the suspended context and play late, all at once: drop it, as
    // a sound nobody could hear.
    if (!canPlayNow()) {
      return -1
    }

    const ctx = audioContext()
    if (ctx.state !== 'running') {
      // The first sound often comes with the gesture that unlocks audio, or
      // the browser interrupted the context: kick it and play anyway.
      void ctx.resume()
    }

    // SoundPool drops the oldest stream once MAX_STREAMS are in flight.
    while (this.streams.length >= Sample.MAX_STREAMS) {
      const oldest = this.streams.shift()
      try {
        oldest?.stop()
      } catch {
        // Already ended.
      }
    }

    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = rate

    const gain = ctx.createGain()
    gain.gain.value = Math.max(leftVolume, rightVolume)

    const sum = leftVolume + rightVolume
    if (sum > 0 && leftVolume !== rightVolume) {
      const panner = ctx.createStereoPanner()
      panner.pan.value = (rightVolume - leftVolume) / sum
      source.connect(gain).connect(panner).connect(ctx.destination)
    } else {
      source.connect(gain).connect(ctx.destination)
    }

    source.onended = (): void => {
      const i = this.streams.indexOf(source)
      if (i !== -1) {
        this.streams.splice(i, 1)
      }
    }

    this.streams.push(source)
    source.start()

    return this.nextStreamId++
  }

  public enable(value: boolean): void {
    this.enabled = value
  }

  public isEnabled(): boolean {
    return this.enabled
  }
}
