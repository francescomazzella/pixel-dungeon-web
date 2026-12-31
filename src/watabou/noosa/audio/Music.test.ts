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

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Music } from './Music'

/** An audio element as far as Music uses it: clearing its source errors, later, as browsers do. */
class FakeAudio {
  public static all: FakeAudio[] = []
  public loop = false
  public volume = 1
  public paused = true
  public onerror: (() => void) | null = null
  private source: string

  constructor(src: string) {
    this.source = src
    FakeAudio.all.push(this)
  }

  public get src(): string {
    return this.source
  }

  public set src(value: string) {
    this.source = value
    if (value === '') {
      queueMicrotask(() => this.onerror?.())
    }
  }

  public removeAttribute(name: string): void {
    if (name === 'src') {
      this.source = ''
    }
  }

  public load(): void {}

  public play(): Promise<void> {
    this.paused = false
    return Promise.resolve()
  }

  public pause(): void {
    this.paused = true
  }
}

const playing = (): string[] => FakeAudio.all.filter((a) => !a.paused).map((a) => a.src)

beforeEach(() => {
  FakeAudio.all = []
  vi.stubGlobal('Audio', FakeAudio)
  Music.INSTANCE.mute() // forgets the last track, which enable would replay
  Music.INSTANCE.enable(true)
  FakeAudio.all = []
})

afterEach(() => {
  Music.INSTANCE.stop()
  vi.unstubAllGlobals()
})

describe('Music', () => {
  it('plays one track at a time, however quickly the scenes change', async () => {
    Music.INSTANCE.play('theme.ogg', true)
    Music.INSTANCE.play('game.ogg', true) // into the game
    await Promise.resolve()
    await Promise.resolve()
    Music.INSTANCE.play('theme.ogg', true) // back to the title
    await Promise.resolve()
    expect(playing()).toHaveLength(1)
    expect(playing()[0]).toMatch(/theme\.ogg$/)
  })

  it('keeps playing a track that is asked for again', () => {
    Music.INSTANCE.play('theme.ogg', true)
    Music.INSTANCE.play('theme.ogg', true)
    expect(FakeAudio.all).toHaveLength(1)
    expect(Music.INSTANCE.isPlaying()).toBe(true)
  })

  it('lets a track go that fails to load, without losing the next', async () => {
    Music.INSTANCE.play('missing.ogg', true)
    FakeAudio.all[0]!.onerror?.()
    expect(Music.INSTANCE.isPlaying()).toBe(false)
    Music.INSTANCE.play('game.ogg', true)
    expect(Music.INSTANCE.isPlaying()).toBe(true)
  })
})
