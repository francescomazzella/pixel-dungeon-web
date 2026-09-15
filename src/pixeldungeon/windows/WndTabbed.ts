/*
 * Pixel Dungeon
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

import { toInt } from '@/java/lang'
import { Game } from '@/watabou/noosa/Game'
import type { NinePatch } from '@/watabou/noosa/NinePatch'
import { Sample } from '@/watabou/noosa/audio/Sample'
import type { BitmapText } from '@/watabou/noosa/BitmapText'
import { Button } from '@/watabou/noosa/ui/Button'
import { Assets } from '@/pixeldungeon/Assets'
import { Chrome } from '@/pixeldungeon/Chrome'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { Window } from '@/pixeldungeon/ui/Window'

/**
 * A window with tabs along its bottom edge.
 *
 * Upstream overloads `add( Tab )` against Group's `add( Gizmo )` and
 * `select( int )` against `select( Tab )`; here they are `addTab` and
 * `selectIndex`.
 */
export class WndTabbed extends Window {
  protected tabs: Tab[] = []
  protected selected: Tab | null = null

  constructor() {
    super(0, 0, Chrome.get('TAB_SET') as NinePatch)
  }

  protected addTab(tab: Tab): Tab {
    tab.setPos(
      this.tabs.length === 0 ? -this.chrome.getMarginLeft() + 1 : this.tabs[this.tabs.length - 1].right(),
      this.height,
    )
    tab.select(false)
    this.add(tab)

    this.tabs.push(tab)

    return tab
  }

  public selectIndex(index: number): void {
    this.select(this.tabs[index])
  }

  public select(tab: Tab): void {
    if (tab !== this.selected) {
      for (const t of this.tabs) {
        if (t === this.selected) {
          t.select(false)
        } else if (t === tab) {
          t.select(true)
        }
      }

      this.selected = tab
    }
  }

  public override resize(w: number, h: number): void {
    // -> super.resize(...), with the tabs' height added to the camera
    this.width = w
    this.height = h

    const chrome = this.chrome
    chrome.size(this.width + chrome.marginHor(), this.height + chrome.marginVer())

    const camera = this.windowCamera()
    camera.resize(toInt(chrome.width), toInt(chrome.getMarginTop() + this.height + this.tabHeight()))
    camera.x = toInt((Game.width - camera.screenWidth) / 2)
    camera.y = toInt((Game.height - camera.screenHeight) / 2)

    this.shadow.boxRect(camera.x / camera.zoom, camera.y / camera.zoom, chrome.width, chrome.height)
    // <- super.resize(...)

    for (const tab of this.tabs) {
      this.remove(tab)
    }

    const tabs = [...this.tabs]
    this.tabs.length = 0

    for (const tab of tabs) {
      this.addTab(tab)
    }
  }

  protected tabHeight(): number {
    return 25
  }

  /** Called by a tab; public because the tab is not an inner class here. */
  public onClick(tab: Tab): void {
    this.select(tab)
  }
}

/** Upstream `WndTabbed.Tab`, an inner class; here it holds its window explicitly. */
export class Tab extends Button {
  protected static readonly CUT = 5

  protected selected = false

  protected bg: NinePatch | null = null

  protected readonly owner: WndTabbed

  constructor(owner: WndTabbed) {
    super()
    this.owner = owner
  }

  protected override layout(): void {
    super.layout()

    // `bg` is still undefined if layout runs during construction.
    if (this.bg !== null && this.bg !== undefined) {
      this.bg.x = this.x
      this.bg.y = this.y
      this.bg.size(this.width, this.height)
    }
  }

  public select(value: boolean): void {
    this.active = !(this.selected = value)

    if (this.bg !== null) {
      this.remove(this.bg)
    }

    this.bg = Chrome.get(this.selected ? 'TAB_SELECTED' : 'TAB_UNSELECTED') as NinePatch
    this.addToBack(this.bg)

    this.layout()
  }

  protected override onClick(): void {
    Sample.INSTANCE.play(Assets.SND_CLICK, 0.7, 0.7, 1.2)
    this.owner.onClick(this)
  }
}

/** Upstream `WndTabbed.LabeledTab`: a tab with a text label. */
export class LabeledTab extends Tab {
  private btLabel!: BitmapText

  constructor(owner: WndTabbed, label: string) {
    super(owner)

    this.btLabel.setText(label)
    this.btLabel.measure()
  }

  protected override createChildren(): void {
    super.createChildren()

    this.btLabel = PixelScene.createText(null, 9)
    this.add(this.btLabel)
  }

  protected override layout(): void {
    super.layout()

    this.btLabel.x = PixelScene.alignUI(this.x + (this.width - this.btLabel.getWidth()) / 2)
    this.btLabel.y = PixelScene.alignUI(this.y + (this.height - this.btLabel.baseLine()) / 2) - 1
    if (!this.selected) {
      this.btLabel.y -= 2
    }
  }

  public override select(value: boolean): void {
    super.select(value)
    this.btLabel.am = this.selected ? 1.0 : 0.6
  }
}
