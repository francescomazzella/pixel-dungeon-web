/*
 * Pixel Dungeon
 * Copyright (C) 2012-2015 Oleg Dolya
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
 * Persistent settings.
 *
 * Upstream is a singleton over Android's `SharedPreferences`; here it is the
 * same singleton over `localStorage`, so call sites keep writing
 * `Preferences.INSTANCE.getInt( ... )`.
 *
 * Values are stored as strings and parsed on read — `localStorage` has no typed
 * accessors — and every access is wrapped, because storage throws outright in
 * private-browsing modes and when site data is blocked.
 */
export class Preferences {
  public static readonly INSTANCE = new Preferences()

  public static readonly KEY_LANDSCAPE = 'landscape'
  public static readonly KEY_IMMERSIVE = 'immersive'
  public static readonly KEY_GOOGLE_PLAY = 'google_play'
  public static readonly KEY_SCALE_UP = 'scaleup'
  public static readonly KEY_MUSIC = 'music'
  public static readonly KEY_SOUND_FX = 'soundfx'
  public static readonly KEY_ZOOM = 'zoom'
  public static readonly KEY_LAST_CLASS = 'last_class'
  public static readonly KEY_CHALLENGES = 'challenges'
  public static readonly KEY_DONATED = 'donated'
  public static readonly KEY_INTRO = 'intro'
  /** Web addition (PORTING.md, "Languages"): the translation chosen, by mod id; '' for English. */
  public static readonly KEY_LANGUAGE = 'language'
  public static readonly KEY_BRIGHTNESS = 'brightness'

  /** Namespaced so the game cannot collide with anything else on the origin. */
  private static readonly PREFIX = 'pd.'

  private constructor() {}

  /**
   * Web addition (PORTING.md, "Replays"): settings that stand in for the
   * player's while a replay plays, read and written in their place. Null:
   * the player's own.
   */
  public static overlay: Map<string, string> | null = null

  /** Every setting the player has, by key (for a recording to carry). */
  public static snapshot(): Record<string, string> {
    const out: Record<string, string> = {}
    try {
      const s = window.localStorage
      for (let i = 0; i < s.length; i++) {
        const key = s.key(i)
        if (key !== null && key.startsWith(Preferences.PREFIX) && !/^pd\.(file|journal)\./.test(key)) {
          out[key.substring(Preferences.PREFIX.length)] = s.getItem(key) ?? ''
        }
      }
    } catch {
      // No storage: no settings.
    }
    return out
  }

  private read(key: string): string | null {
    if (Preferences.overlay !== null) {
      return Preferences.overlay.get(key) ?? null
    }
    try {
      return window.localStorage.getItem(Preferences.PREFIX + key)
    } catch {
      return null
    }
  }

  private write(key: string, value: string): void {
    if (Preferences.overlay !== null) {
      Preferences.overlay.set(key, value)
      return
    }
    try {
      window.localStorage.setItem(Preferences.PREFIX + key, value)
    } catch {
      // Storage unavailable or full; settings simply do not persist.
    }
  }

  public getInt(key: string, defValue: number): number {
    const raw = this.read(key)
    if (raw === null) {
      return defValue
    }
    const value = parseInt(raw, 10)
    return Number.isNaN(value) ? defValue : value
  }

  public getBoolean(key: string, defValue: boolean): boolean {
    const raw = this.read(key)
    if (raw === null) {
      return defValue
    }
    return raw === 'true'
  }

  public getString(key: string, defValue: string): string {
    return this.read(key) ?? defValue
  }

  public putInt(key: string, value: number): void {
    this.write(key, String(Math.trunc(value)))
  }

  public putBoolean(key: string, value: boolean): void {
    this.write(key, value ? 'true' : 'false')
  }

  public putString(key: string, value: string): void {
    this.write(key, value)
  }
}
