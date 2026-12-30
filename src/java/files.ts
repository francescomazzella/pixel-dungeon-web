/*
 * Pixel Dungeon Web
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

/**
 * The app's private files: what upstream reaches as Android's
 * `Game.instance.openFileOutput / openFileInput / deleteFile`.
 *
 * Files live in IndexedDB (web addition, PORTING.md "Divergences"): `initFiles`
 * loads them all into memory before the game starts, reads come from memory,
 * and writes go to memory at once and to the database behind it, so the game
 * keeps upstream's synchronous file calls. Saves written by an older build
 * to `localStorage` move across the first time. Where IndexedDB can't be
 * opened, files stay in `localStorage` as before, each one string under a
 * namespaced key.
 *
 * A write to the store finishes after the call returns, and a page closing
 * meanwhile would lose it, so each one is first journalled to `localStorage`,
 * synchronously, and the entry cleared once the store has it; `initFiles`
 * applies whatever entries a closed page left behind.
 *
 * Either way, every write also lands in memory: storage throws in private
 * browsing and when it is full, and a level the hero just left must still be
 * there when he climbs back, even if it could not be persisted.
 *
 * `exportFiles` / `importFiles` carry them all in and out as one JSON
 * document (`SaveTransfer` offers them in the settings).
 *
 * No upstream counterpart.
 */

import { requestPersistentStorage } from '@/web/platform'

/** Upstream `FileNotFoundException`; InterlevelScene tells it apart. */
export class FileNotFoundError extends Error {
  constructor(name: string) {
    super(`File not found: ${name}`)
    this.name = 'FileNotFoundError'
  }
}

/** Where files persist, when it isn't `localStorage`. */
export interface FileStore {
  loadAll(): Promise<Map<string, string>>
  put(name: string, data: string): Promise<void>
  remove(name: string): Promise<void>
}

const PREFIX = 'pd.file.'

/** Writes on their way to the store: 'W' and the data, or 'D' for a delete. */
const JOURNAL = 'pd.journal.'

const memory = new Map<string, string>()

/** Set once `initFiles` has loaded a store; memory is then the whole truth. */
let store: FileStore | null = null

/** Told of each write and delete (SaveSync); null for none. */
let changeListener: (() => void) | null = null

/** Web addition (PORTING.md, "Save sync"): `fn` runs after each write or delete. */
export function onFilesChanged(fn: (() => void) | null): void {
  changeListener = fn
}

/** The writes still on their way to the store. */
let pending: Promise<unknown> = Promise.resolve()

function persist(write: Promise<void>): void {
  pending = Promise.all([pending, write.catch(reportFailure)])
}

/** Resolves once every write made so far has reached the store. */
export function flushFiles(): Promise<void> {
  return pending.then(() => {})
}

function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

function reportFailure(e: unknown): void {
  // A failed write leaves the in-memory copy serving this session.
  console.error('Saving a file failed', e)
}

/**
 * Set by `useMemoryFiles`: every file lives in memory alone, and nothing
 * reaches the store, the journal or localStorage.
 */
let memoryOnly = false

/**
 * Web addition (PORTING.md, "Replays"): from now on the files are `files`,
 * in memory alone -- a replay plays with the recording's, and leaves the
 * player's saves as they were. Until the page starts over.
 */
export function useMemoryFiles(files: Readonly<Record<string, string>>): void {
  memoryOnly = true
  memory.clear()
  for (const [name, data] of Object.entries(files)) {
    memory.set(name, data)
  }
  store = { loadAll: async () => new Map(), put: async () => {}, remove: async () => {} }
}

function journal(name: string, entry: string): void {
  if (memoryOnly) {
    return
  }
  try {
    storage()?.setItem(JOURNAL + name, entry)
  } catch {
    // Full or blocked: the write still goes to the store, unguarded.
  }
}

/** Clears the entry once the store has it -- unless a later write replaced it. */
function settle(name: string, entry: string): void {
  if (memoryOnly) {
    return
  }
  try {
    const s = storage()
    if (s?.getItem(JOURNAL + name) === entry) {
      s.removeItem(JOURNAL + name)
    }
  } catch {
    // Nothing more to do.
  }
}

/** The files `localStorage` holds under `prefix`, by name. */
function storedFiles(prefix = PREFIX): Map<string, string> {
  const found = new Map<string, string>()
  try {
    const s = storage()
    if (s === null) {
      return found
    }
    for (let i = 0; i < s.length; i++) {
      const key = s.key(i)
      if (key !== null && key.startsWith(prefix)) {
        const data = s.getItem(key)
        if (data !== null) {
          found.set(key.substring(prefix.length), data)
        }
      }
    }
  } catch {
    // Blocked: nothing to find.
  }
  return found
}

/**
 * Loads every file from `backend` (IndexedDB unless told otherwise) into
 * memory, after moving across any still in `localStorage`. If the store can't
 * be opened or read, files stay in `localStorage`, and this still resolves.
 */
export async function initFiles(backend?: FileStore | null): Promise<void> {
  try {
    const opened = backend === undefined ? await openIndexedDB() : backend
    if (opened === null) {
      return
    }
    const files = await opened.loadAll()

    // Saves from before the move: the store's copy, if it has one, is newer.
    const legacy = storedFiles()
    for (const [name, data] of legacy) {
      if (!files.has(name)) {
        await opened.put(name, data)
        files.set(name, data)
      }
    }
    const s = storage()
    for (const name of legacy.keys()) {
      s?.removeItem(PREFIX + name)
    }

    // Writes a closed page never finished: newer than anything stored.
    for (const [name, entry] of storedFiles(JOURNAL)) {
      if (entry.startsWith('W')) {
        files.set(name, entry.substring(1))
        await opened.put(name, entry.substring(1))
      } else {
        files.delete(name)
        await opened.remove(name)
      }
      s?.removeItem(JOURNAL + name)
    }

    // Anything written while the store was loading is newer still.
    for (const [name, data] of memory) {
      if (files.get(name) !== data) {
        persist(opened.put(name, data))
      }
    }
    for (const [name, data] of files) {
      if (!memory.has(name)) {
        memory.set(name, data)
      }
    }
    store = opened
  } catch (e) {
    console.error('Opening the save store failed; using localStorage', e)
  }
}

export function writeFile(name: string, data: string): void {
  memory.set(name, data)
  changeListener?.()
  if (store !== null) {
    // The first save is when keeping them starts to matter.
    if (!memoryOnly) {
      requestPersistentStorage()
    }
    const entry = 'W' + data
    journal(name, entry)
    persist(store.put(name, data).then(() => settle(name, entry)))
    return
  }
  try {
    storage()?.setItem(PREFIX + name, data)
  } catch {
    // Full or blocked: the in-memory copy still serves this session.
  }
}

export function readFile(name: string): string {
  const cached = memory.get(name)
  if (cached !== undefined) {
    return cached
  }
  if (store !== null) {
    throw new FileNotFoundError(name)
  }

  let stored: string | null = null
  try {
    stored = storage()?.getItem(PREFIX + name) ?? null
  } catch {
    stored = null
  }
  if (stored === null) {
    throw new FileNotFoundError(name)
  }

  memory.set(name, stored)
  return stored
}

/** Returns whether there was a file to delete, as Android's does. */
export function deleteFile(name: string): boolean {
  let existed = memory.delete(name)
  if (existed) {
    changeListener?.()
  }
  if (store !== null) {
    if (existed) {
      journal(name, 'D')
      persist(store.remove(name).then(() => settle(name, 'D')))
    }
    return existed
  }
  try {
    const s = storage()
    if (s !== null && s.getItem(PREFIX + name) !== null) {
      s.removeItem(PREFIX + name)
      existed = true
    }
  } catch {
    // Nothing more to do.
  }
  return existed
}

/** Every file's name, sorted. */
export function listFiles(): string[] {
  const names = new Set(memory.keys())
  if (store === null) {
    for (const name of storedFiles().keys()) {
      names.add(name)
    }
  }
  return [...names].sort()
}

// ---- Export and import ------------------------------------------------------

const FORMAT = 'pixel-dungeon-web-saves'
const FORMAT_VERSION = 1
const NAME = /^[A-Za-z0-9._-]+$/

/** Every file, as one JSON document. */
export function exportFiles(gameVersion: string): string {
  const files: Record<string, string> = {}
  for (const name of listFiles()) {
    files[name] = readFile(name)
  }
  return JSON.stringify({ format: FORMAT, version: FORMAT_VERSION, game: gameVersion, files })
}

/**
 * Replaces every file with those in `json`, a document from `exportFiles`,
 * and returns how many there were. A document that isn't one throws before
 * anything is touched.
 */
export function importFiles(json: string): number {
  let doc: unknown
  try {
    doc = JSON.parse(json)
  } catch {
    throw new Error('This is not a Pixel Dungeon save file.')
  }
  const d = doc as { format?: unknown; version?: unknown; files?: unknown }
  if (typeof doc !== 'object' || doc === null || d.format !== FORMAT) {
    throw new Error('This is not a Pixel Dungeon save file.')
  }
  if (typeof d.version !== 'number' || d.version > FORMAT_VERSION) {
    throw new Error('This save file comes from a newer version of the game.')
  }
  if (typeof d.files !== 'object' || d.files === null || Array.isArray(d.files)) {
    throw new Error('This save file is damaged.')
  }
  const entries = Object.entries(d.files as Record<string, unknown>)
  for (const [name, data] of entries) {
    if (!NAME.test(name) || typeof data !== 'string') {
      throw new Error('This save file is damaged.')
    }
  }

  for (const name of listFiles()) {
    deleteFile(name)
  }
  for (const [name, data] of entries) {
    writeFile(name, data as string)
  }
  return entries.length
}

// ---- IndexedDB --------------------------------------------------------------

const DB_NAME = 'pixel-dungeon'
const DB_STORE = 'files'

function request<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  })
}

/** The files store in IndexedDB, or null where there is no IndexedDB. */
async function openIndexedDB(): Promise<FileStore | null> {
  if (typeof indexedDB === 'undefined') {
    return null
  }
  const open = indexedDB.open(DB_NAME, 1)
  open.onupgradeneeded = () => {
    open.result.createObjectStore(DB_STORE)
  }
  const db = await request(open)

  // Each call is its own transaction; IndexedDB runs read-write transactions
  // on one store in the order they were made, so the last write wins.
  const run = (mode: IDBTransactionMode, op: (s: IDBObjectStore) => IDBRequest): Promise<unknown> =>
    new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, mode)
      const r = op(tx.objectStore(DB_STORE))
      tx.oncomplete = () => resolve(r.result)
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error)
    })

  return {
    async loadAll() {
      const tx = db.transaction(DB_STORE, 'readonly')
      const s = tx.objectStore(DB_STORE)
      const [keys, values] = await Promise.all([request(s.getAllKeys()), request(s.getAll())])
      const files = new Map<string, string>()
      keys.forEach((k, i) => files.set(String(k), values[i] as string))
      return files
    },
    async put(name, data) {
      await run('readwrite', (s) => s.put(data, name))
    },
    async remove(name) {
      await run('readwrite', (s) => s.delete(name))
    },
  }
}

/** Tests only: forget the store and every file in memory. */
export function resetFilesForTests(): void {
  memoryOnly = false
  changeListener = null
  store = null
  pending = Promise.resolve()
  memory.clear()
}
