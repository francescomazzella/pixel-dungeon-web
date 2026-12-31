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
import { WEB_VERSION } from '@/version'
import { Daily } from '@/pixeldungeon/Daily'
import { idiv, toInt } from '@/java/lang'

import { skipped } from '@/java/notPorted'
import { BitmapText } from '@/watabou/noosa/BitmapText'
import { Camera } from '@/watabou/noosa/Camera'
import { Game } from '@/watabou/noosa/Game'
import { Music } from '@/watabou/noosa/audio/Music'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Button } from '@/watabou/noosa/ui/Button'
import { Assets } from '@/pixeldungeon/Assets'
import { PixelDungeon } from '@/pixeldungeon/PixelDungeon'
import { gl } from '@/watabou/gl/context'
import { Image } from '@/watabou/noosa/Image'
import { Fireball } from '@/pixeldungeon/effects/Fireball'
import { BannerSprites } from '@/pixeldungeon/effects/BannerSprites'
import { bindLate } from '@/pixeldungeon/late'
import { ModLink } from '@/pixeldungeon/content/ModLink'
import { Archs } from '@/pixeldungeon/ui/Archs'
import { ExitButton } from '@/pixeldungeon/ui/ExitButton'
import { PrefsButton } from '@/pixeldungeon/ui/PrefsButton'
import { PixelScene } from './PixelScene'
import { StartScene } from './StartScene'
import { RankingsScene } from './RankingsScene'
import { BadgesScene } from './BadgesScene'
import { AboutScene } from './AboutScene'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_PLAY = (): string => text('scenes.TitleScene.TXT_PLAY')
const TXT_HIGHSCORES = (): string => text('scenes.TitleScene.TXT_HIGHSCORES')
const TXT_BADGES = (): string => text('scenes.TitleScene.TXT_BADGES')
const TXT_ABOUT = (): string => text('scenes.TitleScene.TXT_ABOUT')

/**
 * The front door: the banner and its torches, the four dashboard buttons, and
 * the version.
 */
export class TitleScene extends PixelScene {
  /** Said once, on the title's next start; null for nothing. */
  public static notice: string | null = null

  public override create(): void {
    // Web addition (PORTING.md, "Replays"): a daily challenge chosen but not
    // begun is let go here.
    Daily.cancel()

    super.create()

    Music.INSTANCE.play(Assets.THEME, true)
    Music.INSTANCE.volume(1)

    PixelScene.uiCamera.visible = false

    const w = Camera.main.width
    const h = Camera.main.height

    const archs = new Archs()
    archs.setSize(w, h)
    this.add(archs)

    const title = BannerSprites.get('PIXEL_DUNGEON')
    this.add(title)

    const height = title.height + (PixelDungeon.landscape() ? DashboardItem.SIZE : DashboardItem.SIZE * 2)

    title.x = (w - title.getWidth()) / 2
    title.y = (h - height) / 2

    this.placeTorch(title.x + 18, title.y + 20)
    this.placeTorch(title.x + title.getWidth() - 18, title.y + 20)

    // The runes over the banner, breathing in and out. Drawn additively so
    // they glow through the letters rather than covering them.
    const signs = new (class extends Image {
      private elapsed = 0

      public override update(): void {
        super.update()
        this.am = Math.sin(-(this.elapsed += Game.elapsed))
      }

      public override draw(): void {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE)
        super.draw()
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      }
    })()
    signs.copy(BannerSprites.get('PIXEL_DUNGEON_SIGNS'))
    signs.x = title.x
    signs.y = title.y
    this.add(signs)

    const btnBadges = new DashboardItem(TXT_BADGES(), 3, () => PixelDungeon.switchNoFade(BadgesScene))
    this.add(btnBadges)

    const btnAbout = new DashboardItem(TXT_ABOUT(), 1, () => PixelDungeon.switchNoFade(AboutScene))
    this.add(btnAbout)

    const btnPlay = new DashboardItem(TXT_PLAY(), 0, () => {
      PixelDungeon.switchNoFade(StartScene)
    })
    this.add(btnPlay)

    const btnHighscores = new DashboardItem(TXT_HIGHSCORES(), 2, () =>
      PixelDungeon.switchNoFade(RankingsScene),
    )
    this.add(btnHighscores)

    if (PixelDungeon.landscape()) {
      const y = (h + height) / 2 - DashboardItem.SIZE
      btnHighscores.setPos(w / 2 - btnHighscores.getWidth(), y)
      btnBadges.setPos(w / 2, y)
      btnPlay.setPos(btnHighscores.left() - btnPlay.getWidth(), y)
      btnAbout.setPos(btnBadges.right(), y)
    } else {
      btnBadges.setPos(w / 2 - btnBadges.getWidth(), (h + height) / 2 - DashboardItem.SIZE)
      btnAbout.setPos(w / 2, (h + height) / 2 - DashboardItem.SIZE)
      btnPlay.setPos(w / 2 - btnPlay.getWidth(), btnAbout.top() - DashboardItem.SIZE)
      btnHighscores.setPos(w / 2, btnPlay.top())
    }

    // Web addition (PORTING.md, "Web platform"): the port's own version, and
    // the release of the original it is a port of.
    const version = new BitmapText(`v${WEB_VERSION} (PD ${Game.version})`, PixelScene.font1x)
    version.measure()
    version.hardlightColor(0x888888)
    version.x = w - version.getWidth()
    version.y = h - version.getHeight()
    this.add(version)

    const btnPrefs = new PrefsButton()
    btnPrefs.setPos(0, 0)
    this.add(btnPrefs)

    const btnExit = new ExitButton()
    btnExit.setPos(w - btnExit.getWidth(), 0)
    this.add(btnExit)

    this.fadeIn()

    // Web addition: something the page's start has to say (a replay that would not play).
    const notice = TitleScene.notice
    TitleScene.notice = null
    if (notice !== null) {
      void import('@/pixeldungeon/windows/WndMessage').then(({ WndMessage }) =>
        this.add(new WndMessage(notice)),
      )
    }

    // Web addition (PORTING.md, "Mods from a link"): a ?mod= link, offered once.
    const link = ModLink.takePending()
    if (link !== null) {
      void import('@/pixeldungeon/windows/WndMods').then(({ WndMods }) => WndMods.fromLink(link))
    }
  }

  private placeTorch(x: number, y: number): void {
    const fb = new Fireball()
    fb.setPos(x, y)
    this.add(fb)
  }
}

/**
 * One of the four buttons under the banner.
 *
 * Upstream builds each as an anonymous subclass overriding `onClick`; here the
 * handler is passed in, since TypeScript has no anonymous classes.
 */
class DashboardItem extends Button {
  public static readonly SIZE = 48

  private static readonly IMAGE_SIZE = 32

  private image!: Image
  private label!: BitmapText

  private readonly onClickHandler: () => void

  constructor(text: string, index: number, onClick: () => void) {
    super()

    this.onClickHandler = onClick

    this.image.frame(
      this.image.texture.uvRect(
        index * DashboardItem.IMAGE_SIZE,
        0,
        (index + 1) * DashboardItem.IMAGE_SIZE,
        DashboardItem.IMAGE_SIZE,
      ),
    )
    this.label.setText(text)
    this.label.measure()

    this.setSize(DashboardItem.SIZE, DashboardItem.SIZE)
  }

  protected override createChildren(): void {
    super.createChildren()

    this.image = new Image(Assets.DASHBOARD)
    this.add(this.image)

    this.label = PixelScene.createText(null, 9)
    this.add(this.label)
  }

  protected override layout(): void {
    super.layout()

    this.image.x = PixelScene.align(Camera.main, this.x + (this.width - this.image.getWidth()) / 2)
    this.image.y = PixelScene.align(Camera.main, this.y)

    this.label.x = PixelScene.align(Camera.main, this.x + (this.width - this.label.getWidth()) / 2)
    this.label.y = PixelScene.align(Camera.main, this.image.y + this.image.getHeight() + 2)
  }

  protected override onTouchDown(): void {
    this.image.brightness(1.5)
    Sample.INSTANCE.play(Assets.SND_CLICK, 1, 1, 0.8)
  }

  protected override onTouchUp(): void {
    this.image.resetColor()
  }

  protected override onClick(): void {
    this.onClickHandler()
  }
}

// ExitButton comes back here; see late.ts.
bindLate('TitleScene', TitleScene)
