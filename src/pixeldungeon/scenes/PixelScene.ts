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
import { idiv, toInt } from '@/java/lang'
import { notPorted as _notPorted } from '@/java/notPorted'
import { gl } from '@/watabou/gl/context'
import { TextureCache } from '@/watabou/gltextures/TextureCache'
import { Touchscreen } from '@/watabou/input/Touchscreen'
import { BitmapText, Font } from '@/watabou/noosa/BitmapText'
import { BitmapTextMultiline } from '@/watabou/noosa/BitmapTextMultiline'
import { Camera } from '@/watabou/noosa/Camera'
import { ColorBlock } from '@/watabou/noosa/ColorBlock'
import { Game } from '@/watabou/noosa/Game'
import type { Badge } from '@/pixeldungeon/Badges'
import { Scene } from '@/watabou/noosa/Scene'
import type { Visual } from '@/watabou/noosa/Visual'
import { BitmapCache } from '@/watabou/utils/BitmapCache'
import { Assets } from '@/pixeldungeon/Assets'
import { PixelDungeon } from '@/pixeldungeon/PixelDungeon'
import { bindLate, late } from '@/pixeldungeon/late'

/**
 * Base of every game scene. Picks an integer zoom so the virtual screen is at
 * least MIN_WIDTH x MIN_HEIGHT, builds the pixel-snapped main camera and a UI
 * camera, and owns the five bitmap fonts.
 *
 * PARTIAL PORT — vertical slice. Only `showBadge` is stubbed.
 */
export class PixelScene extends Scene {
  // Minimum virtual display size for portrait orientation
  public static readonly MIN_WIDTH_P = 128
  public static readonly MIN_HEIGHT_P = 224

  // Minimum virtual display size for landscape orientation
  public static readonly MIN_WIDTH_L = 224
  public static readonly MIN_HEIGHT_L = 160

  public static defaultZoom = 0
  public static minZoom = 0
  public static maxZoom = 0

  public static uiCamera: Camera = null as unknown as Camera

  public static font1x: Font | null = null
  public static font15x: Font | null = null
  public static font2x: Font | null = null
  public static font25x: Font | null = null
  public static font3x: Font | null = null

  /** Every asset `create` reaches for, so callers can preload them. */
  public static readonly FONT_ASSETS: readonly string[] = [
    Assets.FONTS1X,
    Assets.FONTS15X,
    Assets.FONTS2X,
    Assets.FONTS25X,
    Assets.FONTS3X,
  ]

  public override create(): void {
    super.create()

    // Upstream also nulls GameScene.scene here. That would make this module
    // import GameScene, which extends it — a cycle that breaks class
    // evaluation. It is redundant anyway: Game.switchScene always destroys the
    // outgoing scene before creating the next, and GameScene.destroy nulls it.

    let minWidth: number
    let minHeight: number
    if (PixelDungeon.landscape()) {
      minWidth = PixelScene.MIN_WIDTH_L
      minHeight = PixelScene.MIN_HEIGHT_L
    } else {
      minWidth = PixelScene.MIN_WIDTH_P
      minHeight = PixelScene.MIN_HEIGHT_P
    }

    PixelScene.defaultZoom = toInt(Math.ceil(Game.density * 2.5))
    while (
      (Game.width / PixelScene.defaultZoom < minWidth || Game.height / PixelScene.defaultZoom < minHeight) &&
      PixelScene.defaultZoom > 1
    ) {
      PixelScene.defaultZoom--
    }

    if (PixelDungeon.scaleUp()) {
      while (
        Game.width / (PixelScene.defaultZoom + 1) >= minWidth &&
        Game.height / (PixelScene.defaultZoom + 1) >= minHeight
      ) {
        PixelScene.defaultZoom++
      }
    }
    PixelScene.minZoom = 1
    PixelScene.maxZoom = PixelScene.defaultZoom * 2

    Camera.reset(new PixelCamera(PixelScene.defaultZoom))

    const uiZoom = PixelScene.defaultZoom
    PixelScene.uiCamera = Camera.createFullscreen(uiZoom)
    Camera.add(PixelScene.uiCamera)

    if (PixelScene.font1x === null) {
      // 3x5 (6)
      PixelScene.font1x = PixelScene.colorMarked(Assets.FONTS1X, null, Font.LATIN_FULL)
      PixelScene.font1x.baseLine = 6
      PixelScene.font1x.tracking = -1

      // 5x8 (10)
      PixelScene.font15x = PixelScene.colorMarked(Assets.FONTS15X, 12, Font.LATIN_FULL)
      PixelScene.font15x.baseLine = 9
      PixelScene.font15x.tracking = -1

      // 6x10 (12)
      PixelScene.font2x = PixelScene.colorMarked(Assets.FONTS2X, 14, Font.LATIN_FULL)
      PixelScene.font2x.baseLine = 11
      PixelScene.font2x.tracking = -1

      // 7x12 (15)
      PixelScene.font25x = PixelScene.colorMarked(Assets.FONTS25X, 17, Font.LATIN_FULL)
      PixelScene.font25x.baseLine = 13
      PixelScene.font25x.tracking = -1

      // 9x15 (18)
      PixelScene.font3x = PixelScene.colorMarked(Assets.FONTS3X, 22, Font.LATIN_FULL)
      PixelScene.font3x.baseLine = 17
      PixelScene.font3x.tracking = -2
    }
  }

  /**
   * Upstream `Font.colorMarked( BitmapCache.get( asset ), [height,] 0x00000000, chars )`.
   * A null height means the bitmap's own height, as in the three-argument form.
   */
  private static colorMarked(asset: string, height: number | null, chars: string): Font {
    const bmp = BitmapCache.get(asset)
    return Font.colorMarked(TextureCache.get(asset), bmp, height ?? bmp.height, 0x00000000, chars)
  }

  public override destroy(): void {
    super.destroy()
    Touchscreen.event.removeAll()
  }

  public static font: Font = null as unknown as Font
  public static scale = 1

  /** Picks the bitmap font and integer scale that best renders `size` at `zoom`. */
  public static chooseFont(size: number, zoom: number = PixelScene.defaultZoom): void {
    const pt = size * zoom

    const f = (font: Font | null): Font => font as Font

    if (pt >= 19) {
      PixelScene.scale = pt / 19
      if (1.5 <= PixelScene.scale && PixelScene.scale < 2) {
        PixelScene.font = f(PixelScene.font25x)
        PixelScene.scale = toInt(pt / 14)
      } else {
        PixelScene.font = f(PixelScene.font3x)
        PixelScene.scale = toInt(PixelScene.scale)
      }
    } else if (pt >= 14) {
      PixelScene.scale = pt / 14
      if (1.8 <= PixelScene.scale && PixelScene.scale < 2) {
        PixelScene.font = f(PixelScene.font2x)
        PixelScene.scale = toInt(pt / 12)
      } else {
        PixelScene.font = f(PixelScene.font25x)
        PixelScene.scale = toInt(PixelScene.scale)
      }
    } else if (pt >= 12) {
      PixelScene.scale = pt / 12
      if (1.7 <= PixelScene.scale && PixelScene.scale < 2) {
        PixelScene.font = f(PixelScene.font15x)
        PixelScene.scale = toInt(pt / 10)
      } else {
        PixelScene.font = f(PixelScene.font2x)
        PixelScene.scale = toInt(PixelScene.scale)
      }
    } else if (pt >= 10) {
      PixelScene.scale = pt / 10
      if (1.4 <= PixelScene.scale && PixelScene.scale < 2) {
        PixelScene.font = f(PixelScene.font1x)
        PixelScene.scale = toInt(pt / 7)
      } else {
        PixelScene.font = f(PixelScene.font15x)
        PixelScene.scale = toInt(PixelScene.scale)
      }
    } else {
      PixelScene.font = f(PixelScene.font1x)
      PixelScene.scale = Math.max(1, toInt(pt / 7))
    }

    PixelScene.scale /= zoom
  }

  public static createText(text: string | null, size: number): BitmapText {
    PixelScene.chooseFont(size)

    const result = new BitmapText(text ?? '', PixelScene.font)
    result.scale.setBoth(PixelScene.scale)

    return result
  }

  public static createMultiline(text: string | null, size: number): BitmapTextMultiline {
    PixelScene.chooseFont(size)

    const result = new BitmapTextMultiline(text ?? '', PixelScene.font)
    result.scale.setBoth(PixelScene.scale)

    return result
  }

  /** Snaps a coordinate to the camera's pixel grid. */
  public static align(camera: Camera, pos: number): number {
    return toInt(pos * camera.zoom) / camera.zoom
  }

  /** Upstream `align( float )` — for UI elements, snapped at the default zoom. */
  public static alignUI(pos: number): number {
    return toInt(pos * PixelScene.defaultZoom) / PixelScene.defaultZoom
  }

  /** Upstream `align( Visual )`. */
  public static alignVisual(v: Visual): void {
    const c = v.getCamera()
    if (c === null) {
      return
    }
    v.x = PixelScene.align(c, v.x)
    v.y = PixelScene.align(c, v.y)
  }

  public static noFade = false

  protected fadeIn(color?: number, light = false): void {
    if (color === undefined) {
      if (PixelScene.noFade) {
        PixelScene.noFade = false
      } else {
        this.add(new Fader(0xff000000, false))
      }
      return
    }
    this.add(new Fader(color, light))
  }

  /**
   * The badge that swells out of the middle of the screen when one is earned.
   *
   * BadgeBanner comes through `late`: it reaches Speck and the Assets, and
   * this scene is what the whole UI is built on.
   */
  public static showBadge(badge: Badge): void {
    const scene = Game.getScene()
    if (scene === null) {
      return
    }

    const banner = late.BadgeBanner.show(late.Badges.image(badge))
    banner.camera = PixelScene.uiCamera
    banner.x = PixelScene.align(banner.camera, (banner.camera.width - banner.getWidth()) / 2)
    banner.y = PixelScene.align(banner.camera, (banner.camera.height - banner.getHeight()) / 3)
    scene.add(banner)
  }
}

/** A full-screen colour that fades out over one second — the scene transition. */
class Fader extends ColorBlock {
  private static readonly FADE_TIME = 1

  private readonly light: boolean

  private time: number

  constructor(color: number, light: boolean) {
    super(PixelScene.uiCamera.width, PixelScene.uiCamera.height, color)

    this.light = light

    this.camera = PixelScene.uiCamera

    this.setAlpha(1)
    this.time = Fader.FADE_TIME
  }

  public override update(): void {
    super.update()

    if ((this.time -= Game.elapsed) <= 0) {
      this.setAlpha(0)
      this.parent?.remove(this)
    } else {
      this.setAlpha(this.time / Fader.FADE_TIME)
    }
  }

  public override draw(): void {
    if (this.light) {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE)
      super.draw()
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
    } else {
      super.draw()
    }
  }
}

/** The main camera, with its scroll snapped to whole screen pixels so tiles never shimmer. */
class PixelCamera extends Camera {
  constructor(zoom: number) {
    super(
      idiv(toInt(Game.width - Math.ceil(Game.width / zoom) * zoom), 2),
      idiv(toInt(Game.height - Math.ceil(Game.height / zoom) * zoom), 2),
      toInt(Math.ceil(Game.width / zoom)),
      toInt(Math.ceil(Game.height / zoom)),
      zoom,
    )
  }

  protected override updateMatrix(): void {
    const sx = PixelScene.align(this, this.scroll.x + this.shakeX)
    const sy = PixelScene.align(this, this.scroll.y + this.shakeY)

    const matrix = this.matrix
    matrix[0] = +this.zoom * Camera.invW2
    matrix[5] = -this.zoom * Camera.invH2

    matrix[12] = -1 + this.x * Camera.invW2 - sx * matrix[0]
    matrix[13] = +1 - this.y * Camera.invH2 - sy * matrix[5]
  }
}

// PixelDungeon.switchNoFade reaches the noFade flag through `late`.
bindLate('PixelScene', PixelScene)
