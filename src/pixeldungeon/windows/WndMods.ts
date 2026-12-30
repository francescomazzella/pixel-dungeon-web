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

import { toInt } from '@/java/lang'
import { flushFiles } from '@/java/files'
import { Game } from '@/watabou/noosa/Game'
import { ModError, Mods } from '@/pixeldungeon/content/Mods'
import { ModLink } from '@/pixeldungeon/content/ModLink'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { CheckBox } from '@/pixeldungeon/ui/CheckBox'
import { RedButton } from '@/pixeldungeon/ui/RedButton'
import { Window } from '@/pixeldungeon/ui/Window'
import { WndMessage } from './WndMessage'
import { WndOptions } from './WndOptions'
import { text } from '@/pixeldungeon/content/Strings'

/**
 * The installed mods, from the title's settings: each turned on or off,
 * another installed from a file, one removed. Changes take a restart.
 *
 * Web addition (PORTING.md, "Divergences"); no upstream counterpart.
 */
export class WndMods extends Window {
  private static readonly WIDTH = 112
  private static readonly BTN_HEIGHT = 20
  private static readonly GAP = 2

  private static get TXT_CODE_TITLE(): string {
    return text('windows.WndMods.TXT_CODE_TITLE')
  }

  private static get TXT_CODE_WARNING(): string {
    return text('windows.WndMods.TXT_CODE_WARNING')
  }

  private static get TXT_CODE_YES(): string {
    return text('windows.WndMods.TXT_CODE_YES')
  }

  private static get TXT_CODE_MARK(): string {
    return text('windows.WndMods.TXT_CODE_MARK')
  }

  private static get TXT_TITLE(): string {
    return text('windows.WndMods.TXT_TITLE')
  }

  private static get TXT_NONE(): string {
    return text('windows.WndMods.TXT_NONE')
  }

  private static get TXT_INSTALL(): string {
    return text('windows.WndMods.TXT_INSTALL')
  }

  private static get TXT_REMOVE(): string {
    return text('windows.WndMods.TXT_REMOVE')
  }

  private static get TXT_RESTART(): string {
    return text('windows.WndMods.TXT_RESTART')
  }

  private static get TXT_REMOVE_TITLE(): string {
    return text('windows.WndMods.TXT_REMOVE_TITLE')
  }

  private static get TXT_CANCEL(): string {
    return text('windows.WndMods.TXT_CANCEL')
  }

  private static get TXT_REMOVE_INFO(): string {
    return text('windows.WndMods.TXT_REMOVE_INFO')
  }

  private static get TXT_INSTALLED(): string {
    return text('windows.WndMods.TXT_INSTALLED')
  }

  private static get TXT_LINK_TITLE(): string {
    return text('windows.WndMods.TXT_LINK_TITLE')
  }

  private static get TXT_LINK_INFO(): string {
    return text('windows.WndMods.TXT_LINK_INFO')
  }

  private static get TXT_LINK_REPLACES(): string {
    return text('windows.WndMods.TXT_LINK_REPLACES')
  }

  private static get TXT_LINK_YES(): string {
    return text('windows.WndMods.TXT_LINK_YES')
  }

  /** Whether anything changed since the page started. */
  private static changed = false

  constructor() {
    super()
    const W = WndMods.WIDTH
    const GAP = WndMods.GAP

    const title = PixelScene.createText(WndMods.TXT_TITLE, 9)
    title.hardlightColor(Window.TITLE_COLOR)
    title.measure()
    title.x = toInt((W - title.getWidth()) / 2)
    this.add(title)
    let bottom = title.y + title.getHeight() + GAP * 2

    const installed = Mods.installed()
    if (installed.length === 0) {
      const none = PixelScene.createMultiline(WndMods.TXT_NONE, 6)
      none.maxWidth = W
      none.measure()
      none.y = bottom
      this.add(none)
      bottom = none.y + none.getHeight() + GAP
    }
    for (const { mod, enabled } of installed) {
      const box = new (class extends CheckBox {
        protected override onClick(): void {
          super.onClick()
          Mods.setEnabled(mod.id, this.checked())
          WndMods.markChanged()
        }
      })(Mods.runsCode(mod) ? WndMods.TXT_CODE_MARK.replace('%s', mod.name) : mod.name)
      box.setRect(0, bottom, W, WndMods.BTN_HEIGHT)
      box.setChecked(enabled)
      this.add(box)
      bottom = box.bottom() + GAP
    }

    const wnd = this
    const half = (W - GAP) / 2
    const btnInstall = new (class extends RedButton {
      protected override onClick(): void {
        wnd.hide()
        WndMods.pickFile()
      }
    })(WndMods.TXT_INSTALL)
    btnInstall.setRect(0, bottom + GAP, installed.length > 0 ? half : W, WndMods.BTN_HEIGHT)
    this.add(btnInstall)

    if (installed.length > 0) {
      const btnRemove = new (class extends RedButton {
        protected override onClick(): void {
          wnd.hide()
          WndMods.askRemove()
        }
      })(WndMods.TXT_REMOVE)
      btnRemove.setRect(btnInstall.right() + GAP, btnInstall.top(), half, WndMods.BTN_HEIGHT)
      this.add(btnRemove)
    }

    const btnRestart = new (class extends RedButton {
      protected override onClick(): void {
        WndMods.restart()
      }
    })(WndMods.TXT_RESTART)
    btnRestart.setRect(0, btnInstall.bottom() + GAP, W, WndMods.BTN_HEIGHT)
    btnRestart.enable(WndMods.changed)
    this.add(btnRestart)
    WndMods.restartButton = btnRestart

    this.resize(W, toInt(btnRestart.bottom()))
  }

  private static restartButton: RedButton | null = null

  private static markChanged(): void {
    WndMods.changed = true
    WndMods.restartButton?.enable(true)
  }

  /** Everything built from content was built from the old mods: start over. */
  public static restart(): void {
    void flushFiles().then(() => location.reload())
  }

  private static pickFile(): void {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json,.js,.mjs,application/json,text/javascript'
    input.addEventListener('change', () => {
      const file = input.files?.[0]
      if (file === undefined) {
        return
      }
      if (/\.m?js$/i.test(file.name)) {
        // Code: nothing in it runs before the player says so.
        void file.text().then((source) => WndMods.askToRunCode(file.name, source))
      } else {
        void file.text().then(WndMods.install)
      }
    })
    input.click()
  }

  /** Warns that a mod runs code, and installs it only on a yes. */
  public static askToRunCode(fileName: string, source: string): void {
    Game.getScene()?.add(
      new (class extends WndOptions {
        protected override onSelect(index: number): void {
          if (index === 0) {
            void WndMods.installCode(source)
          } else {
            Game.getScene()?.add(new WndMods())
          }
        }
      })(
        WndMods.TXT_CODE_TITLE,
        WndMods.TXT_CODE_WARNING.replace('%s', fileName),
        WndMods.TXT_CODE_YES,
        WndMods.TXT_CANCEL,
      ),
    )
  }

  private static async installCode(source: string): Promise<void> {
    const scene = Game.getScene()
    try {
      const mod = await Mods.installCode(source)
      WndMods.changed = true
      scene?.add(new WndMods())
      scene?.add(new WndMessage(WndMods.TXT_INSTALLED.replace('%s', mod.name)))
    } catch (e) {
      scene?.add(new WndMessage(e instanceof Error ? e.message : String(e)))
    }
  }

  /**
   * Web addition (PORTING.md, "Mods from a link"): fetches the mod a link
   * names and offers it -- a data mod by its name and host, a code mod with
   * the code warning. Nothing installs unless the player says so.
   */
  public static async fromLink(url: URL | ModError): Promise<void> {
    const say = (e: unknown): void => {
      Game.getScene()?.add(new WndMessage(e instanceof Error ? e.message : String(e)))
    }
    if (url instanceof ModError) {
      say(url)
      return
    }
    let source: string
    let code: boolean
    try {
      ;({ source, code } = await ModLink.fetch(url))
    } catch (e) {
      say(e)
      return
    }
    if (code) {
      WndMods.askToRunCode(url.host + url.pathname, source)
      return
    }

    let info: string
    try {
      const mod = Mods.parse(source)
      if (mod.script !== undefined) {
        throw new ModError('A mod with code is installed from its .js file.')
      }
      Mods.check(mod)
      info = Utils.format(WndMods.TXT_LINK_INFO, mod.name, url.host, mod.description ?? '')
      if (Mods.installed().some((m) => m.mod.id === mod.id)) {
        info += '\n\n' + WndMods.TXT_LINK_REPLACES
      }
    } catch (e) {
      say(e)
      return
    }
    Game.getScene()?.add(
      new (class extends WndOptions {
        protected override onSelect(index: number): void {
          if (index === 0) {
            WndMods.install(source)
          }
        }
      })(WndMods.TXT_LINK_TITLE, info.trim(), WndMods.TXT_LINK_YES, WndMods.TXT_CANCEL),
    )
  }

  /** Installs the mod in `json` and says how that went. */
  public static install(json: string): void {
    const scene = Game.getScene()
    try {
      const mod = Mods.install(json)
      WndMods.changed = true
      scene?.add(new WndMods())
      scene?.add(new WndMessage(WndMods.TXT_INSTALLED.replace('%s', mod.name)))
    } catch (e) {
      scene?.add(new WndMessage(e instanceof Error ? e.message : String(e)))
    }
  }

  private static askRemove(): void {
    const installed = Mods.installed()
    Game.getScene()?.add(
      new (class extends WndOptions {
        protected override onSelect(index: number): void {
          const chosen = installed[index]
          if (chosen !== undefined) {
            Mods.remove(chosen.mod.id)
            WndMods.changed = true
          }
          Game.getScene()?.add(new WndMods())
        }
      })(
        WndMods.TXT_REMOVE_TITLE,
        WndMods.TXT_REMOVE_INFO,
        ...installed.map((m) => m.mod.name),
        WndMods.TXT_CANCEL,
      ),
    )
  }
}
