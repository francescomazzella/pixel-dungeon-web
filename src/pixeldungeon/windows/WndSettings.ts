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

import { Accessibility } from '@/pixeldungeon/ui/Accessibility'
import { toInt } from '@/java/lang'
import { Camera } from '@/watabou/noosa/Camera'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Assets } from '@/pixeldungeon/Assets'
import { PixelDungeon } from '@/pixeldungeon/PixelDungeon'
import { SaveSync } from '@/pixeldungeon/SaveSync'
import { SaveTransfer } from '@/pixeldungeon/SaveTransfer'
import { WndMods } from './WndMods'
import { WndKeys } from './WndKeys'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { CheckBox } from '@/pixeldungeon/ui/CheckBox'
import { RedButton } from '@/pixeldungeon/ui/RedButton'
import { Toolbar } from '@/pixeldungeon/ui/Toolbar'
import { Window } from '@/pixeldungeon/ui/Window'
import { Strings, text } from '@/pixeldungeon/content/Strings'
import { Preferences } from '@/pixeldungeon/Preferences'
import { late } from '@/pixeldungeon/late'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { WndOptions } from './WndOptions'
import { WndReplays } from './WndReplays'

/**
 * Settings, in two shapes. In a run it offers zoom, brightness and the second
 * quickslot; from the title it offers the UI scale and the orientation.
 */
export class WndSettings extends Window {
  private static get TXT_ZOOM_IN(): string {
    return text('windows.WndSettings.TXT_ZOOM_IN')
  }

  private static get TXT_ZOOM_OUT(): string {
    return text('windows.WndSettings.TXT_ZOOM_OUT')
  }

  private static get TXT_ZOOM_DEFAULT(): string {
    return text('windows.WndSettings.TXT_ZOOM_DEFAULT')
  }

  private static get TXT_SCALE_UP(): string {
    return text('windows.WndSettings.TXT_SCALE_UP')
  }

  private static get TXT_IMMERSIVE(): string {
    return text('windows.WndSettings.TXT_IMMERSIVE')
  }

  private static get TXT_MUSIC(): string {
    return text('windows.WndSettings.TXT_MUSIC')
  }

  private static get TXT_SOUND(): string {
    return text('windows.WndSettings.TXT_SOUND')
  }

  private static get TXT_BRIGHTNESS(): string {
    return text('windows.WndSettings.TXT_BRIGHTNESS')
  }

  private static get TXT_QUICKSLOT(): string {
    return text('windows.WndSettings.TXT_QUICKSLOT')
  }

  private static get TXT_SWITCH_PORT(): string {
    return text('windows.WndSettings.TXT_SWITCH_PORT')
  }

  private static get TXT_SWITCH_LAND(): string {
    return text('windows.WndSettings.TXT_SWITCH_LAND')
  }

  private static get TXT_EXPORT(): string {
    return text('windows.WndSettings.TXT_EXPORT')
  }

  private static get TXT_IMPORT(): string {
    return text('windows.WndSettings.TXT_IMPORT')
  }

  private static get TXT_LANGUAGE(): string {
    return text('windows.WndSettings.TXT_LANGUAGE')
  }

  private static get TXT_LANGUAGE_IS(): string {
    return text('windows.WndSettings.TXT_LANGUAGE_IS')
  }

  private static get TXT_ENGLISH(): string {
    return text('windows.WndSettings.TXT_ENGLISH')
  }

  private static get TXT_LARGE_TEXT(): string {
    return text('windows.WndSettings.TXT_LARGE_TEXT')
  }

  private static get TXT_COLOR_BLIND(): string {
    return text('windows.WndSettings.TXT_COLOR_BLIND')
  }

  private static get TXT_CONTROLS(): string {
    return text('windows.WndSettings.TXT_CONTROLS')
  }

  private static get TXT_MODS(): string {
    return text('windows.WndSettings.TXT_MODS')
  }

  private static readonly WIDTH = 112
  private static readonly BTN_HEIGHT = 20
  private static readonly GAP = 2

  private btnZoomOut: RedButton | null = null
  private btnZoomIn: RedButton | null = null

  constructor(inGame: boolean) {
    super()

    const wnd = this
    let btnImmersive: CheckBox | null = null

    if (inGame) {
      const w = WndSettings.BTN_HEIGHT

      this.btnZoomOut = new (class extends RedButton {
        protected override onClick(): void {
          wnd.zoom(Camera.main.zoom - 1)
        }
      })(WndSettings.TXT_ZOOM_OUT)
      this.btnZoomOut.setRect(0, 0, w, WndSettings.BTN_HEIGHT)
      this.add(this.btnZoomOut)

      this.btnZoomIn = new (class extends RedButton {
        protected override onClick(): void {
          wnd.zoom(Camera.main.zoom + 1)
        }
      })(WndSettings.TXT_ZOOM_IN)
      this.btnZoomIn.setRect(WndSettings.WIDTH - w, 0, w, WndSettings.BTN_HEIGHT)
      this.add(this.btnZoomIn)

      const btnDefault = new (class extends RedButton {
        protected override onClick(): void {
          wnd.zoom(PixelScene.defaultZoom)
        }
      })(WndSettings.TXT_ZOOM_DEFAULT)
      btnDefault.setRect(
        this.btnZoomOut.right(),
        0,
        WndSettings.WIDTH - this.btnZoomIn.getWidth() - this.btnZoomOut.getWidth(),
        WndSettings.BTN_HEIGHT,
      )
      this.add(btnDefault)

      this.updateEnabled()
    } else {
      const btnScaleUp = new (class extends CheckBox {
        protected override onClick(): void {
          super.onClick()
          PixelDungeon.setScaleUp(this.checked())
        }
      })(WndSettings.TXT_SCALE_UP)
      btnScaleUp.setRect(0, 0, WndSettings.WIDTH, WndSettings.BTN_HEIGHT)
      btnScaleUp.setChecked(PixelDungeon.scaleUp())
      this.add(btnScaleUp)

      btnImmersive = new (class extends CheckBox {
        protected override onClick(): void {
          super.onClick()
          PixelDungeon.immerse(this.checked())
        }
      })(WndSettings.TXT_IMMERSIVE)
      btnImmersive.setRect(
        0,
        btnScaleUp.bottom() + WndSettings.GAP,
        WndSettings.WIDTH,
        WndSettings.BTN_HEIGHT,
      )
      // Upstream's immersive mode is the browser's fullscreen here (PORTING.md,
      // "Divergences"); upstream gates it on Android API 19, which every
      // browser with the Fullscreen API passes.
      btnImmersive.setChecked(PixelDungeon.immersed())
      btnImmersive.enable(document.fullscreenEnabled)
      this.add(btnImmersive)
    }

    const btnMusic = new (class extends CheckBox {
      protected override onClick(): void {
        super.onClick()
        PixelDungeon.setMusic(this.checked())
      }
    })(WndSettings.TXT_MUSIC)
    btnMusic.setRect(
      0,
      (btnImmersive !== null ? btnImmersive.bottom() : WndSettings.BTN_HEIGHT) + WndSettings.GAP,
      WndSettings.WIDTH,
      WndSettings.BTN_HEIGHT,
    )
    btnMusic.setChecked(PixelDungeon.music())
    this.add(btnMusic)

    const btnSound = new (class extends CheckBox {
      protected override onClick(): void {
        super.onClick()
        PixelDungeon.setSoundFx(this.checked())
        Sample.INSTANCE.play(Assets.SND_CLICK)
      }
    })(WndSettings.TXT_SOUND)
    btnSound.setRect(0, btnMusic.bottom() + WndSettings.GAP, WndSettings.WIDTH, WndSettings.BTN_HEIGHT)
    btnSound.setChecked(PixelDungeon.soundFx())
    this.add(btnSound)

    if (inGame) {
      const btnBrightness = new (class extends CheckBox {
        protected override onClick(): void {
          super.onClick()
          PixelDungeon.setBrightness(this.checked())
        }
      })(WndSettings.TXT_BRIGHTNESS)
      btnBrightness.setRect(0, btnSound.bottom() + WndSettings.GAP, WndSettings.WIDTH, WndSettings.BTN_HEIGHT)
      btnBrightness.setChecked(PixelDungeon.brightness())
      this.add(btnBrightness)

      const btnQuickslot = new (class extends CheckBox {
        protected override onClick(): void {
          super.onClick()
          Toolbar.setSecondQuickslot(this.checked())
        }
      })(WndSettings.TXT_QUICKSLOT)
      btnQuickslot.setRect(
        0,
        btnBrightness.bottom() + WndSettings.GAP,
        WndSettings.WIDTH,
        WndSettings.BTN_HEIGHT,
      )
      btnQuickslot.setChecked(Toolbar.secondQuickslot())
      this.add(btnQuickslot)

      this.resize(
        WndSettings.WIDTH,
        toInt(this.addControls(this.addAccessibility(btnQuickslot.bottom())).bottom()),
      )
    } else {
      const btnOrientation = new (class extends RedButton {
        protected override onClick(): void {
          PixelDungeon.setLandscape(!PixelDungeon.landscape())
        }
      })(WndSettings.orientationText())
      btnOrientation.setRect(
        0,
        btnSound.bottom() + WndSettings.GAP,
        WndSettings.WIDTH,
        WndSettings.BTN_HEIGHT,
      )
      this.add(btnOrientation)

      // Web addition (PORTING.md, "Divergences"): saves in and out.
      const btnExport = new (class extends RedButton {
        protected override onClick(): void {
          SaveTransfer.exportSaves()
        }
      })(WndSettings.TXT_EXPORT)
      const half = (WndSettings.WIDTH - WndSettings.GAP) / 2
      btnExport.setRect(0, btnOrientation.bottom() + WndSettings.GAP, half, WndSettings.BTN_HEIGHT)
      this.add(btnExport)

      const wnd = this
      const btnImport = new (class extends RedButton {
        protected override onClick(): void {
          wnd.hide()
          SaveTransfer.importSaves()
        }
      })(WndSettings.TXT_IMPORT)
      btnImport.setRect(btnExport.right() + WndSettings.GAP, btnExport.top(), half, WndSettings.BTN_HEIGHT)
      this.add(btnImport)

      // Web addition: player-installed mods (content/Mods).
      const btnMods = new (class extends RedButton {
        protected override onClick(): void {
          // hide() takes the window off its parent: keep the parent first.
          const parent = wnd.parent
          wnd.hide()
          parent?.add(new WndMods())
        }
      })(WndSettings.TXT_MODS)
      btnMods.setRect(0, this.addSync(btnExport.bottom()) + WndSettings.GAP, half, WndSettings.BTN_HEIGHT)
      this.add(btnMods)

      // Web addition (PORTING.md, "Replays").
      const btnReplays = new (class extends RedButton {
        protected override onClick(): void {
          const parent = wnd.parent
          wnd.hide()
          parent?.add(new WndReplays())
        }
      })(text('windows.WndSettings.TXT_REPLAYS'))
      btnReplays.setRect(btnMods.right() + WndSettings.GAP, btnMods.top(), half, WndSettings.BTN_HEIGHT)
      this.add(btnReplays)

      this.resize(
        WndSettings.WIDTH,
        toInt(this.addControls(this.addLanguage(this.addAccessibility(btnMods.bottom()))).bottom()),
      )
    }
  }

  /** Web addition (PORTING.md, "Quality of life"): seeing the game better. Returns the bottom. */
  private addAccessibility(below: number): number {
    const large = new (class extends CheckBox {
      protected override onClick(): void {
        super.onClick()
        Accessibility.setLargeText(this.checked())
      }
    })(WndSettings.TXT_LARGE_TEXT)
    large.setRect(0, below + WndSettings.GAP, WndSettings.WIDTH, WndSettings.BTN_HEIGHT)
    large.setChecked(Accessibility.largeText())
    this.add(large)

    const colors = new (class extends CheckBox {
      protected override onClick(): void {
        super.onClick()
        Accessibility.setColorBlind(this.checked())
      }
    })(WndSettings.TXT_COLOR_BLIND)
    colors.setRect(0, large.bottom() + WndSettings.GAP, WndSettings.WIDTH, WndSettings.BTN_HEIGHT)
    colors.setChecked(Accessibility.colorBlind())
    this.add(colors)
    return colors.bottom()
  }

  /**
   * Web addition (PORTING.md, "Save sync"): a file the saves are kept in, where
   * the browser can write one. Returns the bottom (`below` where it cannot).
   */
  private addSync(below: number): number {
    if (!SaveSync.supported()) {
      return below
    }
    const wnd = this
    const status = SaveSync.status()
    const label = {
      off: text('SaveSync.TXT_BUTTON_OFF'),
      on: text('SaveSync.TXT_BUTTON_ON'),
      paused: text('SaveSync.TXT_BUTTON_PAUSED'),
      conflict: text('SaveSync.TXT_BUTTON_CONFLICT'),
    }[status]
    const btn = new (class extends RedButton {
      protected override onClick(): void {
        const parent = wnd.parent
        wnd.hide()
        if (status === 'off') {
          void SaveSync.choose()
        } else if (status === 'paused') {
          void SaveSync.unpause()
        } else if (status === 'conflict') {
          SaveSync.ui.conflict(SaveSync.fileName())
        } else {
          parent?.add(
            new (class extends WndOptions {
              protected override onSelect(index: number): void {
                if (index === 0) {
                  void SaveSync.stop()
                }
              }
            })(
              text('SaveSync.TXT_TITLE'),
              text('SaveSync.TXT_INFO').replace('%s', SaveSync.fileName()),
              text('SaveSync.TXT_STOP'),
              text('SaveSync.TXT_CANCEL'),
            ),
          )
        }
      }
    })(label)
    btn.setRect(0, below + WndSettings.GAP, WndSettings.WIDTH, WndSettings.BTN_HEIGHT)
    this.add(btn)
    return btn.bottom()
  }

  /**
   * Web addition (PORTING.md, "Languages"): English, or a translation mod
   * that is on. Choosing one redraws the title in it. Returns the bottom.
   */
  private addLanguage(below: number): number {
    const wnd = this
    const languages = [{ id: '', name: WndSettings.TXT_ENGLISH }, ...Strings.languages()]
    const current = languages.find((l) => l.id === Strings.language()) ?? languages[0]!
    const btn = new (class extends RedButton {
      protected override onClick(): void {
        const parent = wnd.parent
        wnd.hide()
        parent?.add(
          new (class extends WndOptions {
            protected override onSelect(index: number): void {
              const chosen = languages[index]!
              Strings.setLanguage(chosen.id)
              Preferences.INSTANCE.putString(Preferences.KEY_LANGUAGE, chosen.id)
              PixelDungeon.switchNoFade(late.TitleScene)
            }
          })(WndSettings.TXT_LANGUAGE, '', ...languages.map((l) => (l === current ? '> ' + l.name : l.name))),
        )
      }
    })(Utils.format(WndSettings.TXT_LANGUAGE_IS, current.name))
    btn.setRect(0, below + WndSettings.GAP, WndSettings.WIDTH, WndSettings.BTN_HEIGHT)
    btn.enable(languages.length > 1)
    this.add(btn)
    return btn.bottom()
  }

  /** Web addition (PORTING.md, "Quality of life"): keys and pad buttons. */
  private addControls(below: number): RedButton {
    const wnd = this
    const btn = new (class extends RedButton {
      protected override onClick(): void {
        // hide() takes the window off its parent: keep the parent first.
        const parent = wnd.parent
        wnd.hide()
        parent?.add(new WndKeys())
      }
    })(WndSettings.TXT_CONTROLS)
    btn.setRect(0, below + WndSettings.GAP, WndSettings.WIDTH, WndSettings.BTN_HEIGHT)
    this.add(btn)
    return btn
  }

  private zoom(value: number): void {
    Camera.main.setZoom(value)
    PixelDungeon.setZoom(toInt(value - PixelScene.defaultZoom))

    this.updateEnabled()
  }

  private updateEnabled(): void {
    const zoom = Camera.main.zoom
    this.btnZoomIn?.enable(zoom < PixelScene.maxZoom)
    this.btnZoomOut?.enable(zoom > PixelScene.minZoom)
  }

  private static orientationText(): string {
    return PixelDungeon.landscape() ? WndSettings.TXT_SWITCH_PORT : WndSettings.TXT_SWITCH_LAND
  }
}
