/*
 * Pixel Dungeon
 * Copyright (C) 2012-2015 Oleg Dolya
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

import { existsSync, readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Game } from './Game'

const MANIFEST = 'reference/pixel-dungeon/AndroidManifest.xml'

describe('Game.version', () => {
  it('is the ported release, as the title screen and the saves show it', () => {
    expect(Game.version).toBe('1.9.1')
  })

  // The reference checkout is gitignored (`pnpm reference` fetches it), so
  // this only runs where it is present.
  it.runIf(existsSync(MANIFEST))('matches the versionName in the upstream manifest', () => {
    const versionName = /android:versionName="([^"]+)"/.exec(readFileSync(MANIFEST, 'utf8'))?.[1]
    expect(Game.version).toBe(versionName)
  })
})

describe('fullscreen', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  function stubDocument(fullscreenElement: unknown) {
    const doc = {
      fullscreenElement,
      documentElement: { requestFullscreen: vi.fn(() => Promise.resolve()) },
      exitFullscreen: vi.fn(() => Promise.resolve()),
    }
    vi.stubGlobal('document', doc)
    return doc
  }

  it('asks the browser to enter, and to leave, only when that changes something', () => {
    let doc = stubDocument(null)
    Game.setFullscreen(true)
    expect(doc.documentElement.requestFullscreen).toHaveBeenCalledTimes(1)
    Game.setFullscreen(false)
    expect(doc.exitFullscreen).not.toHaveBeenCalled()

    doc = stubDocument({})
    Game.setFullscreen(false)
    expect(doc.exitFullscreen).toHaveBeenCalledTimes(1)
    Game.setFullscreen(true)
    expect(doc.documentElement.requestFullscreen).not.toHaveBeenCalled()
  })

  it('reports the page as it is', () => {
    stubDocument(null)
    expect(Game.isFullscreen()).toBe(false)
    stubDocument({})
    expect(Game.isFullscreen()).toBe(true)
  })

  it('does nothing without a document', () => {
    expect(() => Game.setFullscreen(true)).not.toThrow()
    expect(Game.isFullscreen()).toBe(false)
  })
})
