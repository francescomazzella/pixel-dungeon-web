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

import { Preferences } from '@/pixeldungeon/Preferences'

/** One palette: the colours that carry meaning. RGB; the health bar's ARGB. */
interface PaletteDef {
  readonly positive: number
  readonly negative: number
  readonly warning: number
  readonly neutral: number
  readonly hpBg: number
  readonly hpLvl: number
}

/** Upstream's: green good, red bad, orange a warning, yellow of note. */
const STANDARD: PaletteDef = {
  positive: 0x00ff00,
  negative: 0xff0000,
  warning: 0xff8800,
  neutral: 0xffff00,
  hpBg: 0xffcc0000,
  hpLvl: 0xff00ee00,
}

/**
 * After Okabe and Ito's colours, told apart with the common colour-vision
 * deficiencies: sky blue good, a deep vermilion bad, orange a warning,
 * yellow of note; the health bar blue over vermilion, not green over red.
 * Their vermilion (0xd55e00) is darkened here, as it sat close to the
 * orange; Accessibility.test.ts checks each pair stays apart as protanopes
 * and deuteranopes see them. (Upstream's green and yellow all but merge
 * for protanopes.)
 */
const COLOR_BLIND: PaletteDef = {
  positive: 0x56b4e9,
  negative: 0xcc4400,
  warning: 0xe69f00,
  neutral: 0xf0e442,
  hpBg: 0xffcc4400,
  hpLvl: 0xff56b4e9,
}

const KEY_COLOR_BLIND = 'colorblind'
const KEY_LARGE_TEXT = 'large_text'

/**
 * Settings for seeing the game better: a colour-blind-safe palette, and
 * larger text in the game log and the message window. Web addition
 * (PORTING.md, "Quality of life").
 */
export class Accessibility {
  private constructor() {}

  private static colorBlindOn: boolean | null = null
  private static largeTextOn: boolean | null = null
  private static readonly listeners: (() => void)[] = []

  public static colorBlind(): boolean {
    return (Accessibility.colorBlindOn ??= Preferences.INSTANCE.getBoolean(KEY_COLOR_BLIND, false))
  }

  public static setColorBlind(value: boolean): void {
    Accessibility.colorBlindOn = value
    Preferences.INSTANCE.putBoolean(KEY_COLOR_BLIND, value)
    Accessibility.changed()
  }

  public static largeText(): boolean {
    return (Accessibility.largeTextOn ??= Preferences.INSTANCE.getBoolean(KEY_LARGE_TEXT, false))
  }

  public static setLargeText(value: boolean): void {
    Accessibility.largeTextOn = value
    Preferences.INSTANCE.putBoolean(KEY_LARGE_TEXT, value)
    Accessibility.changed()
  }

  /** The palette in use. */
  public static palette(): PaletteDef {
    return Accessibility.colorBlind() ? COLOR_BLIND : STANDARD
  }

  /**
   * The log's text size (PixelScene sizes): upstream's 6, or 9. Sizes pick a
   * font and a whole-number scale for the screen's zoom, so the next few
   * sizes up can look the same as 6 (at zoom 7, 6 to 8 do); 9 is larger at
   * every zoom text is drawn at (the default zoom, ceil(density * 2.5): 2
   * and up), by a fifth to a half.
   */
  public static logTextSize(): number {
    return Accessibility.largeText() ? 9 : 6
  }

  /**
   * A meaningful colour from either palette as the palette in use has it;
   * any other colour as it is. For text coloured before a change.
   */
  public static recolor(color: number): number {
    const now = Accessibility.palette()
    for (const p of [STANDARD, COLOR_BLIND]) {
      for (const key of ['positive', 'negative', 'warning', 'neutral'] as const) {
        if (p[key] === color) {
          return now[key]
        }
      }
    }
    return color
  }

  /** `f` runs after either setting changes (the log rebuilds itself). */
  public static onChange(f: () => void): () => void {
    Accessibility.listeners.push(f)
    return () => {
      const i = Accessibility.listeners.indexOf(f)
      if (i >= 0) {
        Accessibility.listeners.splice(i, 1)
      }
    }
  }

  private static changed(): void {
    for (const f of [...Accessibility.listeners]) {
      f()
    }
  }

  /** Forgets what was read (tests). */
  public static resetForTests(): void {
    Accessibility.colorBlindOn = null
    Accessibility.largeTextOn = null
  }
}
