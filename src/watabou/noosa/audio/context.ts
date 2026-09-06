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
 * This module owns that one-time unlock and lets Music re-attempt a play that
 * was refused.
 *
 * No upstream counterpart.
 */

let context: AudioContext | null = null

const pending: (() => void)[] = []
let listening = false

export function audioContext(): AudioContext {
  if (context === null) {
    context = new AudioContext()
    listenForGesture()
  }
  return context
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
    void context?.resume()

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
