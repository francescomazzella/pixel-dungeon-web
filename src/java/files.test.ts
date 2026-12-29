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
  deleteFile,
  exportFiles,
  FileNotFoundError,
  flushFiles,
  type FileStore,
  importFiles,
  initFiles,
  listFiles,
  readFile,
  resetFilesForTests,
  writeFile,
} from './files'

/** A Storage over a Map, enough for files.ts. */
function fakeLocalStorage(): Storage & { map: Map<string, string> } {
  const map = new Map<string, string>()
  return {
    map,
    get length() {
      return map.size
    },
    key: (i: number) => [...map.keys()][i] ?? null,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
    clear: () => map.clear(),
  }
}

/** A FileStore over a Map, recording its writes. */
function fakeStore(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial))
  const store: FileStore & { map: Map<string, string> } = {
    map,
    loadAll: vi.fn(async () => new Map(map)),
    put: vi.fn(async (name: string, data: string) => void map.set(name, data)),
    remove: vi.fn(async (name: string) => void map.delete(name)),
  }
  return store
}

const flush = () => new Promise((r) => setTimeout(r, 0))

let local: ReturnType<typeof fakeLocalStorage>

beforeEach(() => {
  resetFilesForTests()
  local = fakeLocalStorage()
  vi.stubGlobal('window', { localStorage: local })
})

afterEach(() => {
  vi.unstubAllGlobals()
  resetFilesForTests()
})

describe('without a store, files live in localStorage', () => {
  it('writes, reads, lists and deletes', () => {
    writeFile('game.dat', 'g')
    expect(local.map.get('pd.file.game.dat')).toBe('g')
    local.map.set('pd.file.old.dat', 'o')
    expect(readFile('old.dat')).toBe('o')
    expect(listFiles()).toEqual(['game.dat', 'old.dat'])
    expect(deleteFile('game.dat')).toBe(true)
    expect(deleteFile('game.dat')).toBe(false)
    expect(() => readFile('game.dat')).toThrow(FileNotFoundError)
  })

  it('stays there when there is no store to open', async () => {
    await initFiles(null)
    writeFile('a.dat', 'a')
    expect(local.map.get('pd.file.a.dat')).toBe('a')
  })

  it('stays there when the store fails to load', async () => {
    const store = fakeStore()
    store.loadAll = async () => {
      throw new Error('broken')
    }
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await initFiles(store)
    writeFile('a.dat', 'a')
    expect(local.map.get('pd.file.a.dat')).toBe('a')
    expect(store.put).not.toHaveBeenCalled()
  })
})

describe('with a store', () => {
  it('loads every file, and reads and writes go through memory to the store', async () => {
    const store = fakeStore({ 'game.dat': 'g', 'badges.dat': 'b' })
    await initFiles(store)
    expect(readFile('game.dat')).toBe('g')
    expect(listFiles()).toEqual(['badges.dat', 'game.dat'])

    writeFile('game.dat', 'g2')
    expect(readFile('game.dat')).toBe('g2')
    await flush()
    expect(store.map.get('game.dat')).toBe('g2')
    expect(local.map.size).toBe(0)

    expect(deleteFile('badges.dat')).toBe(true)
    await flush()
    expect(store.map.has('badges.dat')).toBe(false)
    expect(() => readFile('badges.dat')).toThrow(FileNotFoundError)
  })

  it('ignores localStorage once the store is open', async () => {
    await initFiles(fakeStore())
    local.map.set('pd.file.stray.dat', 's')
    expect(() => readFile('stray.dat')).toThrow(FileNotFoundError)
  })

  it('moves saves across from localStorage, keeping the store copy where both exist', async () => {
    local.map.set('pd.file.old.dat', 'from local')
    local.map.set('pd.file.both.dat', 'stale')
    local.map.set('unrelated', 'kept')
    const store = fakeStore({ 'both.dat': 'fresh' })
    await initFiles(store)

    expect(store.map.get('old.dat')).toBe('from local')
    expect(store.map.get('both.dat')).toBe('fresh')
    expect(readFile('both.dat')).toBe('fresh')
    expect([...local.map.keys()]).toEqual(['unrelated'])
  })

  it('keeps a write made while the store was loading', async () => {
    const store = fakeStore({ 'game.dat': 'old' })
    writeFile('game.dat', 'new')
    await initFiles(store)
    expect(readFile('game.dat')).toBe('new')
    await flush()
    expect(store.map.get('game.dat')).toBe('new')
  })

  it('reports a failed write and keeps serving the file', async () => {
    const store = fakeStore()
    await initFiles(store)
    store.put = async () => {
      throw new Error('full')
    }
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    writeFile('game.dat', 'g')
    await flush()
    expect(error).toHaveBeenCalled()
    expect(readFile('game.dat')).toBe('g')
  })
})

describe('export and import', () => {
  it('round-trips every file, and an import replaces what was there', async () => {
    const store = fakeStore({ 'game.dat': 'g', 'rankings.dat': 'r' })
    await initFiles(store)
    const json = exportFiles('1.9.1')
    expect(JSON.parse(json)).toMatchObject({ format: 'pixel-dungeon-web-saves', version: 1, game: '1.9.1' })

    deleteFile('rankings.dat')
    writeFile('other.dat', 'x')
    expect(importFiles(json)).toBe(2)
    expect(listFiles()).toEqual(['game.dat', 'rankings.dat'])
    expect(readFile('rankings.dat')).toBe('r')
    await flushFiles()
    expect([...store.map.keys()].sort()).toEqual(['game.dat', 'rankings.dat'])
  })

  it('turns away what is not a save file, touching nothing', () => {
    writeFile('game.dat', 'g')
    const bad = [
      'not json',
      '[]',
      JSON.stringify({ format: 'something else', version: 1, files: {} }),
      JSON.stringify({ format: 'pixel-dungeon-web-saves', version: 2, files: {} }),
      JSON.stringify({ format: 'pixel-dungeon-web-saves', version: 1, files: [] }),
      JSON.stringify({ format: 'pixel-dungeon-web-saves', version: 1, files: { 'a.dat': 3 } }),
      JSON.stringify({ format: 'pixel-dungeon-web-saves', version: 1, files: { '../x': 'a' } }),
    ]
    for (const json of bad) {
      expect(() => importFiles(json), json).toThrow()
    }
    expect(readFile('game.dat')).toBe('g')
    expect(listFiles()).toEqual(['game.dat'])
  })
})

describe('flushFiles', () => {
  it('waits for every write still on its way', async () => {
    const store = fakeStore()
    await initFiles(store)
    let finish = () => {}
    store.put = vi.fn(
      (name: string, data: string) =>
        new Promise<void>((resolve) => {
          finish = () => {
            store.map.set(name, data)
            resolve()
          }
        }),
    )
    writeFile('game.dat', 'g')
    let flushed = false
    const f = flushFiles().then(() => (flushed = true))
    await flush()
    expect(flushed).toBe(false)
    finish()
    await f
    expect(store.map.get('game.dat')).toBe('g')
  })
})

describe('the journal: a write a closing page never finished', () => {
  /** A store whose writes never finish, as when the page closes mid-write. */
  function stuckStore(initial: Record<string, string> = {}) {
    const store = fakeStore(initial)
    store.put = vi.fn(() => new Promise<void>(() => {}))
    store.remove = vi.fn(() => new Promise<void>(() => {}))
    return store
  }

  it('is applied on the next start, newer than what the store holds', async () => {
    const first = stuckStore({ 'game.dat': 'old', 'level.dat': 'gone soon' })
    await initFiles(first)
    writeFile('game.dat', 'new')
    deleteFile('level.dat')
    expect(local.map.get('pd.journal.game.dat')).toBe('Wnew')

    // The page closes; the next one opens the same store, unchanged.
    resetFilesForTests()
    const next = fakeStore({ 'game.dat': 'old', 'level.dat': 'gone soon' })
    await initFiles(next)
    expect(readFile('game.dat')).toBe('new')
    expect(() => readFile('level.dat')).toThrow(FileNotFoundError)
    expect(next.map.get('game.dat')).toBe('new')
    expect(next.map.has('level.dat')).toBe(false)
    expect([...local.map.keys()].filter((k) => k.startsWith('pd.journal.'))).toEqual([])
  })

  it('is cleared once the store has the write, but not by an older write finishing', async () => {
    const store = fakeStore()
    await initFiles(store)
    const finishers: (() => void)[] = []
    store.put = vi.fn(
      (name: string, data: string) =>
        new Promise<void>((resolve) => {
          finishers.push(() => {
            store.map.set(name, data)
            resolve()
          })
        }),
    )
    writeFile('game.dat', 'one')
    writeFile('game.dat', 'two')
    finishers[0]()
    await flush()
    expect(local.map.get('pd.journal.game.dat')).toBe('Wtwo')
    finishers[1]()
    await flushFiles()
    expect(local.map.has('pd.journal.game.dat')).toBe(false)
  })
})
