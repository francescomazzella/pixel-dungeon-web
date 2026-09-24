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


/**
 * The app's private files — what upstream reaches as Android's
 * `Game.instance.openFileOutput / openFileInput / deleteFile`.
 *
 * Each file is one string under a namespaced `localStorage` key. Every write
 * also lands in an in-memory copy, which reads prefer: storage throws in
 * private browsing and when it is full, and a level the hero just left must
 * still be there when he climbs back, even if it could not be persisted.
 *
 * No upstream counterpart.
 */

/** Upstream `FileNotFoundException`; InterlevelScene tells it apart. */
export class FileNotFoundError extends Error {
  constructor(name: string) {
    super(`File not found: ${name}`)
    this.name = 'FileNotFoundError'
  }
}

const PREFIX = 'pd.file.'

const memory = new Map<string, string>()

function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

export function writeFile(name: string, data: string): void {
  memory.set(name, data)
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
