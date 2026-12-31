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
import { type Key, Keys } from '@/watabou/input/Keys'
import type { BitmapText } from '@/watabou/noosa/BitmapText'
import { Button } from '@/watabou/noosa/ui/Button'
import { Game } from '@/watabou/noosa/Game'
import { text } from '@/pixeldungeon/content/Strings'
import { ACTIONS, type ActionId, KeyBindings } from '@/pixeldungeon/scenes/KeyBindings'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { RedButton } from '@/pixeldungeon/ui/RedButton'
import { Window } from '@/pixeldungeon/ui/Window'
import { WndMessage } from './WndMessage'

const WIDTH = 136
const ROW = 8
const BTN_HEIGHT = 16
const GAP = 2
/** Keys shown on a row; more are there, and counted. */
const SHOWN = 3

const TXT_TITLE = (): string => text('windows.WndKeys.TXT_TITLE')
const TXT_RESET = (): string => text('windows.WndKeys.TXT_RESET')
const TXT_NONE = (): string => text('windows.WndKeys.TXT_NONE')
const TXT_PRESS = (): string => text('windows.WndKeys.TXT_PRESS')
const TXT_CLEAR = (): string => text('windows.WndKeys.TXT_CLEAR')
const TXT_CANCEL = (): string => text('windows.WndKeys.TXT_CANCEL')
const TXT_MOVED = (): string => text('windows.WndKeys.TXT_MOVED')
/** Each action's name, a key apiece so the text check can find them. */
const NAMES: Readonly<Record<ActionId, () => string>> = {
  up: () => text('windows.WndKeys.up'),
  down: () => text('windows.WndKeys.down'),
  left: () => text('windows.WndKeys.left'),
  right: () => text('windows.WndKeys.right'),
  upLeft: () => text('windows.WndKeys.upLeft'),
  upRight: () => text('windows.WndKeys.upRight'),
  downLeft: () => text('windows.WndKeys.downLeft'),
  downRight: () => text('windows.WndKeys.downRight'),
  wait: () => text('windows.WndKeys.wait'),
  rest: () => text('windows.WndKeys.rest'),
  search: () => text('windows.WndKeys.search'),
  inventory: () => text('windows.WndKeys.inventory'),
  examine: () => text('windows.WndKeys.examine'),
  quickslot1: () => text('windows.WndKeys.quickslot1'),
  quickslot2: () => text('windows.WndKeys.quickslot2'),
  messages: () => text('windows.WndKeys.messages'),
  explore: () => text('windows.WndKeys.explore'),
  descend: () => text('windows.WndKeys.descend'),
  ascend: () => text('windows.WndKeys.ascend'),
  attack: () => text('windows.WndKeys.attack'),
}
const actionName = (id: ActionId): string => NAMES[id]()

/** What an action's keys read as on its row. */
export function keysLabel(codes: readonly number[]): string {
  if (codes.length === 0) {
    return TXT_NONE()
  }
  const names = codes.slice(0, SHOWN).map((c) => Keys.nameOf(c))
  return names.join(', ') + (codes.length > SHOWN ? ` +${codes.length - SHOWN}` : '')
}

/**
 * The controls: every action and its keys and pad buttons. Choosing one
 * waits for a key (WndBindKey). Web addition (PORTING.md, "Quality of
 * life").
 */
export class WndKeys extends Window {
  constructor() {
    super()

    const title = PixelScene.createText(TXT_TITLE(), 9)
    title.hardlightColor(Window.TITLE_COLOR)
    title.measure()
    title.x = PixelScene.align(PixelScene.uiCamera, (WIDTH - title.getWidth()) / 2)
    this.add(title)

    let pos = title.getHeight() + GAP
    const keys = KeyBindings.keys()
    for (const id of ACTIONS) {
      const row = new KeyRow(id, keysLabel(keys[id]))
      row.setRect(0, pos, WIDTH, ROW)
      this.add(row)
      pos += ROW
    }

    const reset = new (class extends RedButton {
      protected override onClick(): void {
        KeyBindings.reset()
        WndKeys.reopen()
      }
    })(TXT_RESET())
    reset.setRect(0, pos + GAP, WIDTH, BTN_HEIGHT)
    this.add(reset)

    this.resize(WIDTH, toInt(reset.bottom()))
  }

  /** Shows the window afresh, its rows as the bindings now stand. */
  public static reopen(): void {
    const scene = Game.getScene()
    for (const g of scene?.children() ?? []) {
      if (g instanceof WndKeys) {
        g.hide()
      }
    }
    scene?.add(new WndKeys())
  }
}

/** One action: its name, and its keys on the right. */
class KeyRow extends Button {
  private label!: BitmapText
  private keys!: BitmapText

  constructor(
    private readonly action: ActionId,
    keys: string,
  ) {
    super()
    this.label.setText(actionName(action))
    this.label.measure()
    this.keys.setText(keys)
    this.keys.measure()
  }

  protected override createChildren(): void {
    super.createChildren()
    this.label = PixelScene.createText(null, 6)
    this.add(this.label)
    this.keys = PixelScene.createText(null, 6)
    this.keys.hardlightColor(Window.TITLE_COLOR)
    this.add(this.keys)
  }

  protected override layout(): void {
    super.layout()
    this.label.x = this.x
    this.label.y = PixelScene.alignUI(this.y + (this.height - this.label.baseLine()) / 2 - 1)
    this.keys.x = this.x + this.width - this.keys.getWidth()
    this.keys.y = this.label.y
  }

  protected override onClick(): void {
    Game.getScene()?.add(new WndBindKey(this.action))
  }
}

/**
 * Waits for a key for an action: any key but Esc (which cancels) and the
 * menu key is bound to it, and taken off what it did before.
 */
export class WndBindKey extends Window {
  constructor(private readonly action: ActionId) {
    super()
    const message = PixelScene.createMultiline(TXT_PRESS().replace('%s', actionName(action)), 8)
    message.maxWidth = WIDTH
    message.measure()
    this.add(message)

    const wnd = this
    const clear = new (class extends RedButton {
      protected override onClick(): void {
        KeyBindings.clear(wnd.action)
        wnd.hide()
        WndKeys.reopen()
      }
    })(TXT_CLEAR())
    const half = (WIDTH - GAP) / 2
    clear.setRect(0, message.getHeight() + GAP * 2, half, BTN_HEIGHT)
    this.add(clear)

    const cancel = new (class extends RedButton {
      protected override onClick(): void {
        wnd.hide()
      }
    })(TXT_CANCEL())
    cancel.setRect(clear.right() + GAP, clear.top(), half, BTN_HEIGHT)
    this.add(cancel)

    this.resize(WIDTH, toInt(cancel.bottom()))
  }

  public override onSignal(key: Key): void {
    if (!key.pressed || KeyBindings.isReserved(key.code)) {
      // Esc cancels, as in any window.
      super.onSignal(key)
      return
    }
    Keys.event.cancel()
    const was = KeyBindings.bind(this.action, key.code)
    this.hide()
    WndKeys.reopen()
    if (was !== null) {
      Game.getScene()?.add(
        new WndMessage(
          TXT_MOVED()
            .replace('%s', Keys.nameOf(key.code))
            .replace('%s', actionName(was))
            .replace('%s', actionName(this.action)),
        ),
      )
    }
  }
}
