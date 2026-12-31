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

import { WindowFocus } from './WindowFocus'
import { toInt } from '@/java/lang'
import type { Touch } from '@/watabou/input/Touchscreen'
import { type Key, Keys } from '@/watabou/input/Keys'
import { Camera } from '@/watabou/noosa/Camera'
import { Game } from '@/watabou/noosa/Game'
import { Group } from '@/watabou/noosa/Group'
import type { NinePatch } from '@/watabou/noosa/NinePatch'
import { TouchArea } from '@/watabou/noosa/TouchArea'
import type { Listener } from '@/watabou/utils/Signal'
import { Chrome } from '@/pixeldungeon/Chrome'
import { ShadowBox } from '@/pixeldungeon/effects/ShadowBox'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'

/**
 * A modal panel: its own centred camera, a shadow behind it, and a blocker that
 * closes it when the player taps outside. Escape stands in for Android's back
 * key (see Keys).
 */
export class Window extends Group implements Listener<Key> {
  protected width: number
  protected height: number

  protected blocker!: TouchArea
  protected shadow!: ShadowBox
  protected chrome: NinePatch

  public static readonly TITLE_COLOR = 0xffff44

  /** Upstream `Window()`, `Window( w, h )` and `Window( w, h, chrome )`. */
  /** Web addition: the windows up, so the scene under them can tell (a held key's walk waits). */
  public static readonly open = new Set<Window>()

  constructor(width = 0, height = 0, chrome: NinePatch = Chrome.get('WINDOW') as NinePatch) {
    super()
    Window.open.add(this)

    const wnd = this
    this.blocker = new (class extends TouchArea {
      protected override onClick(touch: Touch): void {
        if (!wnd.chrome.overlapsScreenPoint(toInt(touch.current.x), toInt(touch.current.y))) {
          wnd.onBackPressed()
        }
      }
    })(0, 0, PixelScene.uiCamera.width, PixelScene.uiCamera.height)
    this.blocker.camera = PixelScene.uiCamera
    this.add(this.blocker)

    this.chrome = chrome

    this.width = width
    this.height = height

    this.shadow = new ShadowBox()
    this.shadow.am = 0.5
    this.shadow.camera = PixelScene.uiCamera.visible ? PixelScene.uiCamera : Camera.main
    this.add(this.shadow)

    chrome.x = -chrome.getMarginLeft()
    chrome.y = -chrome.getMarginTop()
    chrome.size(width - chrome.x + chrome.getMarginRight(), height - chrome.y + chrome.getMarginBottom())
    this.add(chrome)

    const camera = new Camera(
      0,
      0,
      toInt(chrome.width),
      toInt(chrome.height),
      Window.fittingZoom(chrome.width, chrome.height),
    )
    camera.x = toInt((Game.width - camera.width * camera.zoom) / 2)
    camera.y = toInt((Game.height - camera.height * camera.zoom) / 2)
    camera.scroll.set(chrome.x, chrome.y)
    Camera.add(camera)
    this.camera = camera

    this.boxShadow(camera)

    Keys.event.add(this)
  }

  protected windowCamera(): Camera {
    return this.camera as Camera
  }

  public resize(w: number, h: number): void {
    this.width = w
    this.height = h

    const chrome = this.chrome
    chrome.size(this.width + chrome.marginHor(), this.height + chrome.marginVer())

    const camera = this.windowCamera()
    camera.zoom = Window.fittingZoom(chrome.width, chrome.height)
    camera.resize(toInt(chrome.width), toInt(chrome.height))
    camera.x = toInt((Game.width - camera.screenWidth) / 2)
    camera.y = toInt((Game.height - camera.screenHeight) / 2)

    this.boxShadow(camera)
  }

  /**
   * The zoom a window is drawn at: the game's, as upstream, unless that
   * would run it off the screen (a tall settings window on a short one),
   * then the largest whole zoom that fits it. Web addition (PORTING.md,
   * "Windows that fit").
   */
  public static fittingZoom(width: number, height: number): number {
    const zoom = PixelScene.defaultZoom
    if (width * zoom <= Game.width && height * zoom <= Game.height) {
      return zoom
    }
    return Math.max(1, Math.min(zoom, Math.floor(Game.width / width), Math.floor(Game.height / height)))
  }

  /** The shadow round the window, in its own camera's units (upstream assumes both zooms are the same). */
  private boxShadow(camera: Camera): void {
    const z = this.shadow.camera?.zoom ?? camera.zoom
    this.shadow.boxRect(
      camera.x / z,
      camera.y / z,
      (this.chrome.width * camera.zoom) / z,
      (this.chrome.height * camera.zoom) / z,
    )
  }

  private focusRing: WindowFocus | null = null

  /** The keyboard's place among the buttons, made on first use: after the window is built. */
  protected focus(): WindowFocus {
    if (this.focusRing === null) {
      this.focusRing = new WindowFocus(this, this)
    }
    return this.focusRing
  }

  public hide(): void {
    this.parent?.erase(this)
    this.destroy()
  }

  public override destroy(): void {
    Window.open.delete(this)
    super.destroy()

    if (this.camera !== null) {
      Camera.remove(this.camera)
    }
    Keys.event.remove(this)
  }

  public onSignal(key: Key): void {
    if (key.pressed) {
      switch (key.code) {
        case Keys.BACK:
          this.onBackPressed()
          break
        case Keys.MENU:
          this.onMenuPressed()
          break
        // Web addition (WindowFocus): buttons without a pointer.
        case Keys.DPAD_UP:
          this.focus().move(0, -1)
          break
        case Keys.DPAD_DOWN:
          this.focus().move(0, 1)
          break
        case Keys.DPAD_LEFT:
          this.focus().move(-1, 0)
          break
        case Keys.DPAD_RIGHT:
          this.focus().move(1, 0)
          break
        case Keys.ENTER:
        case Keys.SPACE:
        case Keys.PAD_0:
          this.focus().press()
          break
      }
    }

    Keys.event.cancel()
  }

  public onBackPressed(): void {
    this.hide()
  }

  public onMenuPressed(): void {}
}
