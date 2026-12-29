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
 * The shared AudioContext, and the user-gesture unlock that browsers require.
 *
 * Android hands out a working audio pipeline immediately. Browsers start an
 * AudioContext suspended and reject `HTMLAudioElement.play()` until the user has
 * interacted with the page, so sound started during loading is silently dropped.
 * This module owns that unlock and lets Music re-attempt a play that was
 * refused.
 *
 * Web additions (PORTING.md, "Divergences"): the unlock is re-armed whenever
 * the browser suspends or interrupts the context on its own (iOS does on a
 * call or an app switch), and a sound asked for before any gesture is dropped
 * rather than queued on the suspended context to burst out later.
 *
 * No upstream counterpart.
 */

let context: AudioContext | null = null

const pending: (() => void)[] = []
let listening = false

/** Whether the page has had a gesture that could unlock audio. */
let gestured = false

/** Whether the game itself suspended the context (the tab went hidden). */
let pausedByGame = false

export function audioContext(): AudioContext {
  if (context === null) {
    const ctx = new AudioContext()
    context = ctx
    ctx.onstatechange = (): void => {
      // Suspended or interrupted by the browser, not by us: the next gesture
      // has to start it again.
      if (!pausedByGame && ctx.state !== 'running' && ctx.state !== 'closed') {
        listenForGesture()
      }
    }
    listenForGesture()
  }
  return context
}

/** False until the page has been interacted with: nothing can be heard yet. */
export function hasHadGesture(): boolean {
  if (!gestured) {
    // A gesture before anything listened still counts: the browser keeps
    // its own sticky flag, where it has one.
    const activation = (globalThis.navigator as { userActivation?: { hasBeenActive: boolean } } | undefined)
      ?.userActivation
    gestured = activation?.hasBeenActive === true
  }
  return gestured
}

/**
 * Whether a sound started now would be heard now, or at least on this gesture.
 * Asking also creates the context, so the next gesture is caught.
 */
export function canPlayNow(): boolean {
  audioContext()
  return hasHadGesture() && !pausedByGame
}

/** The game going to the background. */
export function suspendAudio(): void {
  pausedByGame = true
  void context?.suspend()
}

/** The game coming back. If the browser won't resume without a gesture, wait for one. */
export function resumeAudio(): void {
  pausedByGame = false
  const ctx = context
  if (ctx === null) {
    return
  }
  void ctx.resume().then(
    () => {
      if (ctx.state !== 'running') {
        listenForGesture()
      }
    },
    () => listenForGesture(),
  )
}

/** True once the context is running, i.e. the page has been interacted with. */
export function isUnlocked(): boolean {
  return context !== null && context.state === 'running'
}

/**
 * Run `action` when audio is permitted — immediately if it already is.
 * Used by Music to retry a play the autoplay policy refused.
 */
export function whenUnlocked(action: () => void): void {
  if (isUnlocked()) {
    action()
    return
  }
  pending.push(action)
  listenForGesture()
}

function listenForGesture(): void {
  if (listening) {
    return
  }
  listening = true

  // Must be events that grant user activation. `pointerdown` does NOT --
  // and Game calls preventDefault() on it, which additionally suppresses the
  // compatibility mousedown/click. `pointerup` and `mouseup` still fire.
  const types = ['pointerup', 'mouseup', 'touchend', 'keydown', 'click'] as const

  const unlock = (): void => {
    // Kick the context, but do NOT wait for it: `resume()` settles on a later
    // microtask, and a queued `HTMLAudioElement.play()` has to be called from
    // inside the gesture handler to satisfy the autoplay policy.
    gestured = true
    if (!pausedByGame) {
      void context?.resume()
    }

    for (const action of pending.splice(0)) {
      action()
    }

    for (const type of types) {
      window.removeEventListener(type, unlock)
    }
    listening = false
  }

  for (const type of types) {
    window.addEventListener(type, unlock)
  }
}

/** Tests only: forget the context and every listener's state. */
export function resetAudioForTests(): void {
  context = null
  pending.length = 0
  listening = false
  gestured = false
  pausedByGame = false
}
