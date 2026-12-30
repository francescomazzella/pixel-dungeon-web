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
import { exportFiles, listFiles, readFile, resetFilesForTests, writeFile } from '@/java/files'
import { Game } from '@/watabou/noosa/Game'
import { SaveSync, type SyncHandle, type SyncRecord } from './SaveSync'

/** A file on disk, with a clock of its own; `elsewhere` is another device writing. */
class FakeFile implements SyncHandle {
  public readonly name = 'saves.json'
  public data = ''
  public modified = 100
  public writes = 0
  public permission: PermissionState = 'granted'
  public answer: PermissionState = 'granted'
  public broken = false
  private clock = 100

  public async getFile() {
    const data = this.data
    return { lastModified: this.modified, text: async () => data }
  }

  public async createWritable() {
    if (this.broken) {
      throw new Error('The disk is full.')
    }
    let buffer = ''
    return {
      write: async (d: string) => {
        buffer = d
      },
      close: async () => {
        this.data = buffer
        this.modified = ++this.clock
        this.writes++
      },
    }
  }

  public async queryPermission() {
    return this.permission
  }

  public async requestPermission() {
    return this.answer
  }

  public elsewhere(data: string): void {
    this.data = data
    this.modified = ++this.clock
  }
}

let file: FakeFile
let kept: SyncRecord | null
let asked: string[]
let reloaded: number

const saves = (files: Record<string, string>): string =>
  JSON.stringify({ ...(JSON.parse(exportFiles(Game.version)) as object), files })
const later = async (): Promise<void> => {
  await vi.advanceTimersByTimeAsync(SaveSync.DELAY_MS)
  await SaveSync.idle()
}
/** A new page: the record kept, nothing else. */
const reopen = async (): Promise<void> => {
  SaveSync.resetForTests()
  await SaveSync.resume()
  await SaveSync.idle()
}

beforeEach(() => {
  vi.useFakeTimers()
  resetFilesForTests()
  writeFile('game.dat', 'here')
  file = new FakeFile()
  kept = null
  asked = []
  reloaded = 0
  SaveSync.store = {
    load: async () => kept,
    save: async (r) => {
      kept = r === null ? null : { ...r }
    },
  }
  SaveSync.pick = async () => file
  SaveSync.ui = { conflict: (n) => asked.push('conflict ' + n), failed: (m) => asked.push('failed ' + m) }
  SaveSync.reload = () => reloaded++
})

afterEach(() => {
  SaveSync.resetForTests()
  resetFilesForTests()
  vi.useRealTimers()
})

describe('save sync', () => {
  it('writes the saves to the file chosen, and again a moment after they change', async () => {
    await SaveSync.choose()
    await SaveSync.idle()
    expect(SaveSync.status()).toBe('on')
    expect(file.data).toBe(exportFiles(Game.version))
    writeFile('game.dat', 'deeper')
    writeFile('depth2.dat', 'more')
    expect(file.writes).toBe(1)
    await later()
    // One write for a save's several files.
    expect(file.writes).toBe(2)
    expect(JSON.parse(file.data).files).toEqual({ 'game.dat': 'deeper', 'depth2.dat': 'more' })
    expect(asked).toEqual([])
  })

  it('carries on in the next page, without asking, when only this browser wrote', async () => {
    await SaveSync.choose()
    await reopen()
    expect(SaveSync.status()).toBe('on')
    expect(asked).toEqual([])
    writeFile('game.dat', 'next')
    await later()
    expect(JSON.parse(file.data).files['game.dat']).toBe('next')
  })

  it("waits for the browser's leave, asked on a tap", async () => {
    await SaveSync.choose()
    file.permission = 'prompt'
    await reopen()
    expect(SaveSync.status()).toBe('paused')
    const writes = file.writes
    writeFile('game.dat', 'unsent')
    await later()
    expect(file.writes).toBe(writes)
    file.answer = 'denied'
    await SaveSync.unpause()
    expect(SaveSync.status()).toBe('paused')
    file.answer = 'granted'
    await SaveSync.unpause()
    await SaveSync.idle()
    expect(SaveSync.status()).toBe('on')
    expect(JSON.parse(file.data).files['game.dat']).toBe('unsent')
  })

  it("asks before writing over saves another device wrote, and keeps this browser's if told", async () => {
    await SaveSync.choose()
    file.elsewhere(saves({ 'game.dat': 'there' }))
    await reopen()
    expect(SaveSync.status()).toBe('conflict')
    expect(asked).toEqual(['conflict saves.json'])
    expect(JSON.parse(file.data).files['game.dat']).toBe('there')
    // Changes wait meanwhile.
    writeFile('game.dat', 'here too')
    await later()
    expect(JSON.parse(file.data).files['game.dat']).toBe('there')
    await SaveSync.keepThis()
    expect(SaveSync.status()).toBe('on')
    expect(JSON.parse(file.data).files['game.dat']).toBe('here too')
  })

  it("takes the file's saves if told, and does not ask again", async () => {
    await SaveSync.choose()
    file.elsewhere(saves({ 'game.dat': 'there', 'badges.dat': 'shiny' }))
    await reopen()
    const writes = file.writes
    await SaveSync.useFile()
    expect(reloaded).toBe(1)
    expect(listFiles()).toEqual(['badges.dat', 'game.dat'])
    expect(readFile('game.dat')).toBe('there')
    // Importing is not a change to send back.
    await later()
    expect(file.writes).toBe(writes)
    asked = []
    await reopen()
    expect(asked).toEqual([])
    expect(SaveSync.status()).toBe('on')
  })

  it('notices another device writing while it plays, and asks', async () => {
    await SaveSync.choose()
    file.elsewhere(saves({ 'game.dat': 'meanwhile' }))
    writeFile('game.dat', 'mine')
    await later()
    expect(SaveSync.status()).toBe('conflict')
    expect(JSON.parse(file.data).files['game.dat']).toBe('meanwhile')
  })

  it('takes a file of the same saves, or an empty one, as its own', async () => {
    file.elsewhere(exportFiles(Game.version))
    await SaveSync.choose()
    await SaveSync.idle()
    expect(SaveSync.status()).toBe('on')
    expect(asked).toEqual([])
  })

  it('asks when the file chosen holds other saves', async () => {
    file.elsewhere(saves({ 'game.dat': 'old' }))
    await SaveSync.choose()
    expect(asked).toEqual(['conflict saves.json'])
  })

  it('pauses, saying why, when a write fails', async () => {
    await SaveSync.choose()
    file.broken = true
    writeFile('game.dat', 'lost?')
    await later()
    expect(SaveSync.status()).toBe('paused')
    expect(asked).toEqual(['failed The disk is full.'])
  })

  it('stops: the file is left, changes go nowhere, the next page does not sync', async () => {
    await SaveSync.choose()
    await SaveSync.idle()
    await SaveSync.stop()
    const data = file.data
    writeFile('game.dat', 'after')
    await later()
    expect(file.data).toBe(data)
    await reopen()
    expect(SaveSync.status()).toBe('off')
  })

  it('does nothing when the picker is cancelled', async () => {
    SaveSync.pick = () => Promise.reject(new DOMException('no', 'AbortError'))
    await SaveSync.choose()
    expect(SaveSync.status()).toBe('off')
    expect(kept).toBeNull()
  })
})
