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
 * The page around the game: what a browser needs that an Android app gets
 * from its platform.
 *
 * Web addition (PORTING.md, "Divergences"); no upstream counterpart.
 */

/** Offline play and installing: the service worker (production builds only). */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) {
    return
  }
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((e: unknown) => {
      console.warn('The service worker could not be registered', e)
    })
  })
}

let askedForPersistence = false

/**
 * Asks the browser to keep the saves when it runs short of space. Asked once,
 * when the first game is saved: Firefox shows a prompt, and that is a moment
 * the player knows why.
 */
export function requestPersistentStorage(): void {
  if (askedForPersistence) {
    return
  }
  askedForPersistence = true
  const storage = (globalThis.navigator as Navigator | undefined)?.storage
  if (storage?.persist === undefined) {
    return
  }
  void storage
    .persisted()
    .then((already) => (already ? true : storage.persist()))
    .catch(() => false)
}

/** What the player sees when the game can't start at all. */
export function describeStartupFailure(e: unknown): string {
  const message = e instanceof Error ? e.message : String(e)
  if (/WebGL2/.test(message)) {
    return 'Pixel Dungeon needs WebGL 2, which this browser does not offer, or has turned off. Try a current Chrome, Edge, Firefox or Safari, or turn hardware acceleration back on.'
  }
  return 'Pixel Dungeon could not start: ' + message
}

/** Puts `text` over the page, in place of the black canvas. */
export function showStartupFailure(e: unknown): void {
  console.error(e)
  const box = document.createElement('div')
  box.setAttribute('role', 'alert')
  box.style.cssText =
    'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:2em;' +
    'color:#fff;background:#000;font:16px/1.5 system-ui,sans-serif;text-align:center'
  box.textContent = describeStartupFailure(e)
  document.body.appendChild(box)
}
