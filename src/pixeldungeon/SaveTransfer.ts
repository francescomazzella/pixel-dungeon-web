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

import { exportFiles, flushFiles, importFiles } from '@/java/files'
import { Game } from '@/watabou/noosa/Game'
import { WndMessage } from '@/pixeldungeon/windows/WndMessage'
import { WndOptions } from '@/pixeldungeon/windows/WndOptions'
import { text } from '@/pixeldungeon/content/Strings'

/**
 * Saves in and out of the browser, from the title's settings: every file --
 * games in progress, rankings, badges -- as one `.json` download, and back.
 *
 * Web addition (PORTING.md, "Divergences"); no upstream counterpart.
 */
export class SaveTransfer {
  private static get TXT_TITLE(): string {
    return text('SaveTransfer.TXT_TITLE')
  }

  private static get TXT_CONFIRM(): string {
    return text('SaveTransfer.TXT_CONFIRM')
  }

  private static get TXT_YES(): string {
    return text('SaveTransfer.TXT_YES')
  }

  private static get TXT_NO(): string {
    return text('SaveTransfer.TXT_NO')
  }

  /** The download's name: `pixel-dungeon-saves-2026-12-29.json`. */
  public static fileName(date: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0')
    return `pixel-dungeon-saves-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.json`
  }

  public static exportSaves(): void {
    const blob = new Blob([exportFiles(Game.version)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = SaveTransfer.fileName(new Date())
    a.click()
    // The download has its own copy once it starts.
    setTimeout(() => URL.revokeObjectURL(url), 10000)
  }

  /** Asks for a save file, then for confirmation, then imports it and restarts. */
  public static importSaves(): void {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json,application/json'
    input.addEventListener('change', () => {
      const file = input.files?.[0]
      if (file !== undefined) {
        void file.text().then(SaveTransfer.confirm)
      }
    })
    input.click()
  }

  /** The import itself, once there is a document to import. */
  public static confirm(json: string): void {
    let count: number
    try {
      const doc = JSON.parse(json) as { files?: object }
      count = Object.keys(doc.files ?? {}).length
    } catch {
      count = 0
    }
    Game.getScene()?.add(
      new (class extends WndOptions {
        protected override onSelect(index: number): void {
          if (index === 0) {
            SaveTransfer.apply(json)
          }
        }
      })(
        SaveTransfer.TXT_TITLE,
        SaveTransfer.TXT_CONFIRM.replace('%d', String(count)),
        SaveTransfer.TXT_YES,
        SaveTransfer.TXT_NO,
      ),
    )
  }

  /** Imports `json`, or explains why not; on success the page starts over. */
  public static apply(json: string): void {
    try {
      importFiles(json)
    } catch (e) {
      Game.getScene()?.add(new WndMessage(e instanceof Error ? e.message : String(e)))
      return
    }
    // Every loaded thing -- badges, rankings, the games list -- came from the
    // old files: start over once the new ones are written.
    void flushFiles().then(() => location.reload())
  }
}
