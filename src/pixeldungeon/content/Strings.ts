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

import { STRINGS } from './text'

/**
 * The game's text, by key: what upstream wrote as `TXT_` constants, keyed
 * by where each lived (`windows.WndSettings.TXT_MUSIC`; a class's name is
 * added where it differs from its file's). Mods lay their own text over
 * it -- a translation is a mod of nothing but strings.
 *
 * Web addition (PORTING.md, "Content as data"); no upstream counterpart.
 */
export class Strings {
  private constructor() {}

  private static layered = new Map<string, string>()

  public static has(key: string): boolean {
    return Object.hasOwn(STRINGS, key)
  }

  public static keys(): string[] {
    return Object.keys(STRINGS)
  }

  /** The game's own text for `key`, under any mod's. */
  public static original(key: string): string | undefined {
    return Object.hasOwn(STRINGS, key) ? STRINGS[key] : undefined
  }

  /**
   * Text that data names: a key of the game's text (looked up, so a
   * translation reaches it), or else the words themselves, as a mod's own
   * entries give them.
   */
  public static words(keyOrWords: string): string {
    return Strings.has(keyOrWords) ? Strings.get(keyOrWords) : keyOrWords
  }

  public static layer(defs: Readonly<Record<string, string>>): void {
    for (const [key, value] of Object.entries(defs)) {
      Strings.layered.set(key, value)
    }
  }

  public static reset(): void {
    Strings.layered = new Map()
  }

  public static get(key: string): string {
    const value = Strings.layered.get(key) ?? Strings.original(key)
    if (value === undefined) {
      throw new Error(`No text "${key}" in the content`)
    }
    return value
  }
}

/** The text for `key` (Strings.get), as the game's code reads it. */
export function text(key: string): string {
  return Strings.get(key)
}
