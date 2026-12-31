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

import { Generator } from '@/pixeldungeon/items/Generator'
import { Content } from './Content'
import { type ModDef, Mods } from './Mods'

/**
 * Mods under development (dev server only): files from the dev server's mod
 * folder (`PD_MODS_DIR`, default `examples/mods`), named in the page's
 * `?devmods=` and applied over the installed ones without being
 * installed. Saving one re-applies all of the content from the start, so an
 * edit shows without a restart; things already built from the old content
 * (monsters on the floor, items in the pack) keep it.
 *
 * Saves do not record dev mods. Web addition (PORTING.md, "Mod-author
 * tools").
 */
export class DevMods {
  /** The dev server's URL for a mod file. */
  public static readonly PATH = '/__devmods/'

  /** How a file's text is read: from the dev server; tests stand in. */
  public static read: (file: string) => Promise<string> = async (file) => {
    const response = await fetch(DevMods.PATH + encodeURIComponent(file) + '?t=' + Date.now())
    if (!response.ok) {
      throw new Error(`no mod file "${file}" in the dev mods folder (${response.status})`)
    }
    return response.text()
  }

  private static files: string[] = []
  private static installed = true

  /** The files of `?devmods=a.json,b.js,c.ts`. */
  public static filesIn(search: string): string[] {
    const list = new URLSearchParams(search).get('devmods')
    return list === null
      ? []
      : list
          .split(',')
          .map((f) => f.trim())
          .filter((f) => f !== '')
  }

  public static has(file: string): boolean {
    return DevMods.files.includes(file)
  }

  public static active(): readonly string[] {
    return DevMods.files
  }

  /**
   * Starts with `files`, `withInstalled` saying whether the installed mods
   * go under them. Returns what went wrong, one line a file, or nothing.
   */
  public static async start(files: readonly string[], withInstalled: boolean): Promise<string[]> {
    DevMods.files = [...files]
    DevMods.installed = withInstalled
    return DevMods.applyFiles()
  }

  /** The content from the start again: the game's, the installed mods', the dev mods'. */
  public static async reload(): Promise<string[]> {
    Content.reset()
    Generator.reset()
    if (DevMods.installed) {
      await Mods.applyInstalled()
    }
    return DevMods.applyFiles()
  }

  private static async applyFiles(): Promise<string[]> {
    const problems: string[] = []
    for (const file of DevMods.files) {
      try {
        const source = await DevMods.read(file)
        // A .ts mod comes compiled (vite.config.ts, dev-mods): code like a .js one.
        const mod: ModDef = /\.(m?js|ts)$/i.test(file) ? await Mods.fromCode(source) : Mods.parse(source)
        await Mods.apply(mod, true)
      } catch (e) {
        problems.push(`${file}: ${e instanceof Error ? e.message : String(e)}`)
      }
    }
    return problems
  }
}
