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

import { exportFiles, flushFiles, importFiles, onFilesChanged } from '@/java/files'
import { Game } from '@/watabou/noosa/Game'
import { WndMessage } from '@/pixeldungeon/windows/WndMessage'
import { WndOptions } from '@/pixeldungeon/windows/WndOptions'
import { text } from '@/pixeldungeon/content/Strings'

/** The parts of a FileSystemFileHandle sync uses. */
export interface SyncHandle {
  readonly name: string
  getFile(): Promise<{ readonly lastModified: number; text(): Promise<string> }>
  createWritable(): Promise<{ write(data: string): Promise<void>; close(): Promise<void> }>
  queryPermission?(d: { mode: 'readwrite' }): Promise<PermissionState>
  requestPermission?(d: { mode: 'readwrite' }): Promise<PermissionState>
}

/** The file synced to, and its time stamp when this browser last wrote it. */
export interface SyncRecord {
  handle: SyncHandle
  written: number
}

export interface SyncStore {
  load(): Promise<SyncRecord | null>
  save(record: SyncRecord | null): Promise<void>
}

/** What sync asks or tells the player. */
export interface SyncUi {
  /** The file holds other saves than this browser's: which to keep? */
  conflict(fileName: string): void
  failed(message: string): void
}

/**
 * off: no file; on: writing to it; paused: waiting for the browser's leave
 * to write (or after a failed write); conflict: waiting for the player.
 */
export type SyncStatus = 'off' | 'on' | 'paused' | 'conflict'

/**
 * Save sync: every file -- games, rankings, badges -- kept in a file the
 * player picks, as Export saves writes it, rewritten as they change. Put in
 * a folder a cloud drive syncs, it carries the saves between devices.
 *
 * Web addition (PORTING.md, "Save sync"); browsers with the File System
 * Access API only. Nothing is overwritten unasked: when the file changed
 * since this browser last wrote it (another device did), the player picks
 * whose saves to keep.
 */
export class SaveSync {
  /** How long after a change the file is written: a save writes several files. */
  public static DELAY_MS = 2000

  public static store: SyncStore = idbStore()
  public static pick: () => Promise<SyncHandle> = () => picker()
  public static ui: SyncUi = gameUi()

  private static record: SyncRecord | null = null
  private static state: SyncStatus = 'off'
  private static timer: ReturnType<typeof setTimeout> | null = null
  private static writing: Promise<void> = Promise.resolve()

  public static supported(): boolean {
    return typeof window !== 'undefined' && 'showSaveFilePicker' in window
  }

  public static status(): SyncStatus {
    return SaveSync.state
  }

  public static fileName(): string {
    return SaveSync.record?.handle.name ?? ''
  }

  /** On start: picks up the file chosen before, if any. */
  public static async resume(): Promise<void> {
    const record = await SaveSync.store.load().catch(() => null)
    if (record === null) {
      return
    }
    SaveSync.begin(record)
    const permission = (await record.handle.queryPermission?.({ mode: 'readwrite' })) ?? 'granted'
    if (permission === 'granted') {
      await SaveSync.check()
    } else {
      // The browser asks again only on a tap or key: the next one.
      SaveSync.state = 'paused'
      SaveSync.onNextGesture(() => void SaveSync.unpause())
    }
  }

  /** Asks the player for a file (from a tap: the picker needs one), then syncs to it. */
  public static async choose(): Promise<void> {
    let handle: SyncHandle
    try {
      handle = await SaveSync.pick()
    } catch {
      return // Cancelled.
    }
    const record = { handle, written: 0 }
    await SaveSync.store.save(record)
    SaveSync.begin(record)
    await SaveSync.check()
  }

  /** Asks the browser's leave to write again, after a reload (from a tap). */
  public static async unpause(): Promise<void> {
    const handle = SaveSync.record?.handle
    if (handle === undefined || SaveSync.state !== 'paused') {
      return
    }
    const permission =
      (await handle.requestPermission?.({ mode: 'readwrite' }).catch(() => 'denied')) ?? 'granted'
    if (permission === 'granted') {
      await SaveSync.check()
    }
  }

  /** Stops syncing; the file stays as it is. */
  public static async stop(): Promise<void> {
    SaveSync.cancelTimer()
    SaveSync.record = null
    SaveSync.state = 'off'
    onFilesChanged(null)
    await SaveSync.store.save(null)
  }

  /** The player's answer to a conflict: the file's saves, over this browser's. The page starts over. */
  public static async useFile(): Promise<void> {
    const record = SaveSync.record
    if (record === null) {
      return
    }
    try {
      const file = await record.handle.getFile()
      const json = await file.text()
      // Sync waits on the player (conflict) meanwhile, so these writes are not sent back.
      importFiles(json)
      record.written = file.lastModified
      await SaveSync.store.save(record)
    } catch (e) {
      SaveSync.ui.failed(e instanceof Error ? e.message : String(e))
      return
    }
    await flushFiles()
    SaveSync.reload()
  }

  /** The player's answer to a conflict: this browser's saves, over the file's. */
  public static async keepThis(): Promise<void> {
    const record = SaveSync.record
    if (record === null) {
      return
    }
    record.written = (await record.handle.getFile()).lastModified
    SaveSync.state = 'on'
    await SaveSync.writeNow()
  }

  /** Writes now what a change would have written after the delay. */
  public static writeNow(): Promise<void> {
    SaveSync.cancelTimer()
    SaveSync.writing = SaveSync.writing.then(() => SaveSync.write())
    return SaveSync.writing
  }

  /** Resolves once the writes queued so far are done. */
  public static idle(): Promise<void> {
    return SaveSync.writing
  }

  /** Tests only. */
  public static resetForTests(): void {
    SaveSync.cancelTimer()
    SaveSync.record = null
    SaveSync.state = 'off'
    SaveSync.writing = Promise.resolve()
    onFilesChanged(null)
  }

  /** Starts the page over, once the file's saves are in. A test's stand-in. */
  public static reload: () => void = () => location.reload()

  private static begin(record: SyncRecord): void {
    SaveSync.record = record
    onFilesChanged(() => SaveSync.changed())
  }

  /** Compares the file with what this browser last wrote: asks if another changed it, else writes. */
  private static async check(): Promise<void> {
    if (await SaveSync.compare()) {
      await SaveSync.writeNow()
    }
  }

  /**
   * Whether this browser may write the file: true (and on) unless another
   * changed it since, to other saves -- then false, and the player is asked.
   */
  private static async compare(): Promise<boolean> {
    const record = SaveSync.record
    if (record === null) {
      return false
    }
    try {
      const file = await record.handle.getFile()
      if (file.lastModified > record.written) {
        const there = await file.text()
        if (there.trim() !== '' && there !== local()) {
          SaveSync.state = 'conflict'
          SaveSync.ui.conflict(record.handle.name)
          return false
        }
      }
    } catch (e) {
      SaveSync.fail(e)
      return false
    }
    SaveSync.state = 'on'
    return true
  }

  private static changed(): void {
    // (write() checks too; this spares a timer.)
    if (SaveSync.state !== 'on') {
      return
    }
    SaveSync.cancelTimer()
    SaveSync.timer = setTimeout(() => void SaveSync.writeNow(), SaveSync.DELAY_MS)
  }

  private static async write(): Promise<void> {
    const record = SaveSync.record
    if (record === null || SaveSync.state !== 'on') {
      return
    }
    try {
      // Another device wrote since: ask, rather than write over it.
      if ((await record.handle.getFile()).lastModified > record.written && !(await SaveSync.compare())) {
        return
      }
      const out = await record.handle.createWritable()
      await out.write(local())
      await out.close()
      record.written = (await record.handle.getFile()).lastModified
      await SaveSync.store.save(record)
    } catch (e) {
      SaveSync.fail(e)
    }
  }

  private static fail(e: unknown): void {
    SaveSync.state = 'paused'
    SaveSync.ui.failed(e instanceof Error ? e.message : String(e))
  }

  private static cancelTimer(): void {
    if (SaveSync.timer !== null) {
      clearTimeout(SaveSync.timer)
      SaveSync.timer = null
    }
  }

  private static onNextGesture(fn: () => void): void {
    if (typeof window === 'undefined') {
      return
    }
    const once = (): void => {
      window.removeEventListener('pointerdown', once, true)
      window.removeEventListener('keydown', once, true)
      fn()
    }
    window.addEventListener('pointerdown', once, true)
    window.addEventListener('keydown', once, true)
  }

  /** A pending write goes out as the page is hidden, rather than wait. */
  public static installPageHooks(): void {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden' && SaveSync.timer !== null) {
        void SaveSync.writeNow()
      }
    })
  }
}

function local(): string {
  return exportFiles(Game.version)
}

interface PickerWindow {
  showSaveFilePicker(options: object): Promise<SyncHandle>
}

function picker(): Promise<SyncHandle> {
  return (window as unknown as PickerWindow).showSaveFilePicker({
    suggestedName: 'pixel-dungeon-saves.json',
    types: [{ description: 'Pixel Dungeon saves', accept: { 'application/json': ['.json'] } }],
  })
}

/** The handle, kept in IndexedDB (handles survive there, as nowhere else). */
function idbStore(): SyncStore {
  const open = (): Promise<IDBDatabase> =>
    new Promise((resolve, reject) => {
      const r = indexedDB.open('pixel-dungeon-sync', 1)
      r.onupgradeneeded = () => r.result.createObjectStore('sync')
      r.onsuccess = () => resolve(r.result)
      r.onerror = () => reject(r.error)
    })
  const run = async (mode: IDBTransactionMode, op: (s: IDBObjectStore) => IDBRequest): Promise<unknown> => {
    const db = await open()
    return new Promise((resolve, reject) => {
      const tx = db.transaction('sync', mode)
      const r = op(tx.objectStore('sync'))
      tx.oncomplete = () => resolve(r.result)
      tx.onerror = () => reject(tx.error)
    })
  }
  return {
    async load() {
      if (typeof indexedDB === 'undefined') {
        return null
      }
      return ((await run('readonly', (s) => s.get('file'))) as SyncRecord | undefined) ?? null
    },
    async save(record) {
      await run('readwrite', (s) => (record === null ? s.delete('file') : s.put(record, 'file')))
    },
  }
}

/** Asks in the game's own windows, once there is a scene to show them on. */
function gameUi(): SyncUi {
  const show = (make: () => WndOptions | WndMessage): void => {
    const scene = Game.getScene()
    if (scene === null) {
      requestAnimationFrame(() => show(make))
      return
    }
    scene.add(make())
  }
  return {
    conflict(fileName) {
      show(
        () =>
          new (class extends WndOptions {
            protected override onSelect(index: number): void {
              if (index === 0) {
                void SaveSync.useFile()
              } else if (index === 1) {
                void SaveSync.keepThis()
              } else {
                void SaveSync.stop()
              }
            }
          })(
            text('SaveSync.TXT_TITLE'),
            text('SaveSync.TXT_CONFLICT').replace('%s', fileName),
            text('SaveSync.TXT_USE_FILE'),
            text('SaveSync.TXT_KEEP_THIS'),
            text('SaveSync.TXT_STOP'),
          ),
      )
    },
    failed(message) {
      show(() => new WndMessage(text('SaveSync.TXT_FAILED').replace('%s', message)))
    },
  }
}
