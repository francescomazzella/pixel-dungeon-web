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
import {
  audioContext,
  canPlayNow,
  resetAudioForTests,
  resumeAudio,
  suspendAudio,
  whenUnlocked,
} from './context'
import { Sample } from './Sample'

/** Enough of an AudioContext: its state, and the nodes Sample builds. */
class FakeContext {
  public static last: FakeContext
  public static resumeGrants = true
  public state: AudioContextState | 'interrupted' = 'suspended'
  public onstatechange: (() => void) | null = null
  public started = 0
  public destination = {}

  constructor() {
    FakeContext.last = this
  }

  private set(state: FakeContext['state']) {
    this.state = state
    this.onstatechange?.()
  }

  public resume() {
    if (FakeContext.resumeGrants) this.set('running')
    return Promise.resolve()
  }
  public suspend() {
    this.set('suspended')
    return Promise.resolve()
  }
  /** The browser suspending it on its own. */
  public interrupt() {
    this.set('interrupted')
  }

  public createBufferSource() {
    const node = {
      buffer: null,
      playbackRate: { value: 1 },
      onended: null,
      connect: (n: unknown) => n,
      start: () => void this.started++,
      stop: () => {},
    }
    return node
  }
  public createGain() {
    return { gain: { value: 1 }, connect: (n: unknown) => n }
  }
  public createStereoPanner() {
    return { pan: { value: 0 }, connect: (n: unknown) => n }
  }
}

let win: EventTarget

const gesture = () => win.dispatchEvent(new Event('pointerup'))
const settle = () => new Promise((r) => setTimeout(r, 0))

function giveSample(name: string) {
  ;(Sample.INSTANCE as unknown as { buffers: Map<string, unknown> }).buffers.set(name, {})
}

beforeEach(() => {
  resetAudioForTests()
  FakeContext.resumeGrants = true
  win = new EventTarget()
  vi.stubGlobal('window', win)
  vi.stubGlobal('AudioContext', FakeContext)
  Sample.INSTANCE.reset()
  Sample.INSTANCE.enable(true)
})

afterEach(() => {
  vi.unstubAllGlobals()
  resetAudioForTests()
})

describe('the audio unlock', () => {
  it('runs what waited for it on the first gesture', () => {
    audioContext()
    const action = vi.fn()
    whenUnlocked(action)
    expect(action).not.toHaveBeenCalled()
    gesture()
    expect(action).toHaveBeenCalledTimes(1)
    expect(FakeContext.last.state).toBe('running')
  })

  it('re-arms when the browser interrupts the context, but not when the game pauses it', () => {
    const ctx = audioContext() as unknown as FakeContext
    gesture()
    expect(ctx.state).toBe('running')

    suspendAudio()
    expect(ctx.state).toBe('suspended')
    gesture()
    expect(ctx.state).toBe('suspended') // the game's pause holds through a click

    resumeAudio()
    expect(ctx.state).toBe('running')

    ctx.interrupt()
    expect(ctx.state).toBe('interrupted')
    gesture()
    expect(ctx.state).toBe('running')
  })

  it('waits for a gesture when the browser refuses to resume', async () => {
    const ctx = audioContext() as unknown as FakeContext
    gesture()
    suspendAudio()
    FakeContext.resumeGrants = false
    resumeAudio()
    await settle()
    expect(ctx.state).toBe('suspended')
    FakeContext.resumeGrants = true
    gesture()
    expect(ctx.state).toBe('running')
  })
})

describe('Sample.play', () => {
  it('counts a gesture the browser saw before anything listened', () => {
    vi.stubGlobal('navigator', { userActivation: { hasBeenActive: true } })
    giveSample('snd_click.mp3')
    expect(Sample.INSTANCE.play('snd_click.mp3')).toBeGreaterThan(0)
  })

  it('drops a sound before any gesture, rather than holding it for later', () => {
    giveSample('snd_click.mp3')
    expect(canPlayNow()).toBe(false)
    expect(Sample.INSTANCE.play('snd_click.mp3')).toBe(-1)
    gesture()
    expect(FakeContext.last.started).toBe(0)
    expect(Sample.INSTANCE.play('snd_click.mp3')).toBeGreaterThan(0)
    expect(FakeContext.last.started).toBe(1)
  })

  it('drops sounds while the game is in the background', () => {
    giveSample('snd_click.mp3')
    audioContext()
    gesture()
    Sample.INSTANCE.pause()
    expect(Sample.INSTANCE.play('snd_click.mp3')).toBe(-1)
    Sample.INSTANCE.resume()
    expect(Sample.INSTANCE.play('snd_click.mp3')).toBeGreaterThan(0)
  })

  it('loads nothing headless', () => {
    vi.unstubAllGlobals()
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    Sample.INSTANCE.load('snd_click.mp3')
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})
