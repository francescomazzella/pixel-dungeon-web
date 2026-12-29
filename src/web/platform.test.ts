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

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('the startup failure message', () => {
  it('explains a missing WebGL 2, and passes anything else through', async () => {
    const { describeStartupFailure } = await import('./platform')
    expect(describeStartupFailure(new Error('WebGL2 is not available in this browser'))).toContain(
      'needs WebGL 2',
    )
    expect(describeStartupFailure(new Error('chrome.png: 404'))).toBe(
      'Pixel Dungeon could not start: chrome.png: 404',
    )
  })
})

describe('persistent storage', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  it('is asked for once, and only when not already granted', async () => {
    const storage = { persisted: vi.fn(async () => false), persist: vi.fn(async () => true) }
    vi.stubGlobal('navigator', { storage })
    const { requestPersistentStorage } = await import('./platform')
    requestPersistentStorage()
    requestPersistentStorage()
    await new Promise((r) => setTimeout(r, 0))
    expect(storage.persisted).toHaveBeenCalledTimes(1)
    expect(storage.persist).toHaveBeenCalledTimes(1)
  })

  it('is not asked for again when the browser already keeps the saves', async () => {
    const storage = { persisted: vi.fn(async () => true), persist: vi.fn(async () => true) }
    vi.stubGlobal('navigator', { storage })
    const { requestPersistentStorage } = await import('./platform')
    requestPersistentStorage()
    await new Promise((r) => setTimeout(r, 0))
    expect(storage.persist).not.toHaveBeenCalled()
  })

  it('does nothing where there is no storage manager', async () => {
    vi.stubGlobal('navigator', {})
    const { requestPersistentStorage } = await import('./platform')
    expect(() => requestPersistentStorage()).not.toThrow()
  })
})
