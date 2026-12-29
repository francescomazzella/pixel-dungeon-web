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
import { exportFiles, initFiles, listFiles, readFile, resetFilesForTests, writeFile } from '@/java/files'
import { Game } from '@/watabou/noosa/Game'
import { SaveTransfer } from './SaveTransfer'

// Windows need textures; these stand-ins record what they were asked.
vi.mock('@/pixeldungeon/windows/WndMessage', () => ({
  WndMessage: class {
    constructor(public text: string) {}
  },
}))
vi.mock('@/pixeldungeon/windows/WndOptions', () => ({
  WndOptions: class {
    public options: string[]
    constructor(
      public title: string,
      public message: string,
      ...options: string[]
    ) {
      this.options = options
    }
    protected onSelect(_index: number): void {}
  },
}))

type Added = { text?: string; message?: string; onSelect?(i: number): void }

let added: Added[]
let reload: ReturnType<typeof vi.fn>

beforeEach(() => {
  resetFilesForTests()
  added = []
  vi.spyOn(Game, 'getScene').mockReturnValue({ add: (w: Added) => void added.push(w) } as never)
  reload = vi.fn()
  vi.stubGlobal('location', { reload })
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  resetFilesForTests()
})

describe('SaveTransfer', () => {
  it('names the download by the day', () => {
    expect(SaveTransfer.fileName(new Date(2026, 0, 5))).toBe('pixel-dungeon-saves-2026-01-05.json')
  })

  it('asks before importing, saying how many files, and only "Import" imports', async () => {
    writeFile('game.dat', 'g')
    const json = exportFiles('1.9.1')
    writeFile('game.dat', 'changed')

    SaveTransfer.confirm(json)
    expect(added[0].message).toContain('the 1 files')
    added[0].onSelect?.(1)
    expect(readFile('game.dat')).toBe('changed')

    SaveTransfer.confirm(json)
    added[1].onSelect?.(0)
    expect(readFile('game.dat')).toBe('g')
    await vi.waitFor(() => expect(reload).toHaveBeenCalled())
  })

  it('restarts only once the imported files have reached the store', async () => {
    const finishers: (() => void)[] = []
    await initFiles({
      loadAll: async () => new Map(),
      put: () => new Promise<void>((resolve) => finishers.push(resolve)),
      remove: async () => {},
    })
    writeFile('game.dat', 'g')
    const json = exportFiles('1.9.1')

    SaveTransfer.apply(json)
    await new Promise((r) => setTimeout(r, 0))
    expect(reload).not.toHaveBeenCalled()
    finishers.forEach((f) => f())
    await vi.waitFor(() => expect(reload).toHaveBeenCalled())
  })

  it('explains a bad file and keeps the saves', () => {
    writeFile('game.dat', 'g')
    SaveTransfer.apply('{"format":"nope"}')
    expect(added[0].text).toBe('This is not a Pixel Dungeon save file.')
    expect(listFiles()).toEqual(['game.dat'])
    expect(reload).not.toHaveBeenCalled()
  })
})
