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

import { bindLate, late } from '@/pixeldungeon/late'
import { BitmapText } from '@/watabou/noosa/BitmapText'
import { Camera } from '@/watabou/noosa/Camera'
import { Game } from '@/watabou/noosa/Game'
import { Group } from '@/watabou/noosa/Group'
import { Image } from '@/watabou/noosa/Image'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { BitmaskEmitter } from '@/watabou/noosa/particles/BitmaskEmitter'
import type { Emitter } from '@/watabou/noosa/particles/Emitter'
import { Button } from '@/watabou/noosa/ui/Button'
import { Assets } from '@/pixeldungeon/Assets'
import { Badges } from '@/pixeldungeon/Badges'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { GamesInProgress } from '@/pixeldungeon/GamesInProgress'
import { PixelDungeon } from '@/pixeldungeon/PixelDungeon'
import { HeroClasses, type HeroClass } from '@/pixeldungeon/actors/hero/HeroClass'
import { BannerSprites } from '@/pixeldungeon/effects/BannerSprites'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { Archs } from '@/pixeldungeon/ui/Archs'
import { ExitButton } from '@/pixeldungeon/ui/ExitButton'
import { Icons } from '@/pixeldungeon/ui/Icons'
import { RedButton } from '@/pixeldungeon/ui/RedButton'
import { WndMessage } from '@/pixeldungeon/windows/WndMessage'
import { WndClass } from '@/pixeldungeon/windows/WndClass'
import { WndChallenges } from '@/pixeldungeon/windows/WndChallenges'
import { WndOptions } from '@/pixeldungeon/windows/WndOptions'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { InterlevelScene } from './InterlevelScene'
import { PixelScene } from './PixelScene'
import { IntroScene } from './IntroScene'
import { Strings, text } from '@/pixeldungeon/content/Strings'

const BUTTON_HEIGHT = 24
const GAP = 2

const TXT_LOAD = (): string => text('scenes.StartScene.TXT_LOAD')
const TXT_NEW = (): string => text('scenes.StartScene.TXT_NEW')

const TXT_ERASE = (): string => text('scenes.StartScene.TXT_ERASE')
const TXT_DPTH_LVL = (): string => text('scenes.StartScene.TXT_DPTH_LVL')

const TXT_REALLY = (): string => text('scenes.StartScene.TXT_REALLY')
const TXT_WARNING = (): string => text('scenes.StartScene.TXT_WARNING')
const TXT_YES = (): string => text('scenes.StartScene.TXT_YES')
const TXT_NO = (): string => text('scenes.StartScene.TXT_NO')

const TXT_UNLOCK = (): string => text('scenes.StartScene.TXT_UNLOCK')

const TXT_WIN_THE_GAME = (): string => text('scenes.StartScene.TXT_WIN_THE_GAME')

const WIDTH_P = 116
const HEIGHT_P = 220

const WIDTH_L = 224
const HEIGHT_L = 124

/**
 * The class picker: four shields, a New Game button, and a Load Game button
 * when that class has a run going. Tapping the chosen class again describes
 * it (WndClass).
 */
export class StartScene extends PixelScene {
  // Static, like upstream: the scene is rebuilt whenever badges finish loading.
  private static shields = new Map<HeroClass, ClassShield>()

  private buttonX = 0
  private buttonY = 0

  private btnLoad!: GameButton
  private btnNewGame!: GameButton

  /** What each locked class's unlock says (upstream: the huntress's alone). */
  private readonly locks = new Map<HeroClass, Group>()

  public static curClass: HeroClass | null = null

  public override create(): void {
    super.create()

    Badges.loadGlobal()

    PixelScene.uiCamera.visible = false

    const w = Camera.main.width
    const h = Camera.main.height

    let width: number
    let height: number
    if (PixelDungeon.landscape()) {
      width = WIDTH_L
      height = HEIGHT_L
    } else {
      width = WIDTH_P
      height = HEIGHT_P
    }

    const left = (w - width) / 2
    let top = (h - height) / 2
    const bottom = h - top

    const archs = new Archs()
    archs.setSize(w, h)
    this.add(archs)

    const title = BannerSprites.get('SELECT_YOUR_HERO')
    title.x = PixelScene.align(Camera.main, (w - title.getWidth()) / 2)
    title.y = PixelScene.align(Camera.main, top)
    this.add(title)

    this.buttonX = left
    this.buttonY = bottom - BUTTON_HEIGHT

    this.btnNewGame = new GameButton(TXT_NEW(), () => {
      if (StartScene.curClass !== null && GamesInProgress.check(StartScene.curClass) !== null) {
        this.add(
          new ConfirmNewGame(() => {
            this.startNewGame()
          }),
        )
      } else {
        this.startNewGame()
      }
    })
    this.add(this.btnNewGame)

    this.btnLoad = new GameButton(TXT_LOAD(), () => {
      InterlevelScene.mode = 'CONTINUE'
      Game.switchScene(InterlevelScene)
    })
    this.add(this.btnLoad)

    const centralHeight = this.buttonY - title.y - title.getHeight()

    // Upstream's four, and any a mod adds (content/heroes.ts).
    const classes: HeroClass[] = HeroClasses.all()
    StartScene.shields = new Map<HeroClass, ClassShield>()
    for (const cl of classes) {
      const shield = new ClassShield(cl, (picked) => this.updateClass(picked))
      StartScene.shields.set(cl, shield)
      this.add(shield)
    }

    if (PixelDungeon.landscape()) {
      const shieldW = width / classes.length
      const shieldH = Math.min(centralHeight, shieldW)
      // Upstream reads the raw field here and the scaled accessor in the
      // portrait branch below. Mirrored as-is: the banner is never scaled, so
      // the two agree, and matching upstream is worth more than tidying it.
      top = title.y + title.height + (centralHeight - shieldH) / 2
      for (let i = 0; i < classes.length; i++) {
        StartScene.shields.get(classes[i])!.setRect(left + i * shieldW, top, shieldW, shieldH)
      }

      const challenge = new ChallengeButton(this)
      challenge.setPos(w / 2 - challenge.getWidth() / 2, top + shieldH - challenge.getHeight() / 2)
      this.add(challenge)
    } else {
      // Two to a row; upstream's four make two rows.
      const rows = Math.ceil(classes.length / 2)
      const shieldW = width / 2
      const shieldH = Math.min(centralHeight / rows, shieldW * 1.2)
      top = title.y + title.getHeight() + centralHeight / 2 - (shieldH * rows) / 2
      for (let i = 0; i < classes.length; i++) {
        StartScene.shields
          .get(classes[i])!
          .setRect(left + (i % 2) * shieldW, top + Math.floor(i / 2) * shieldH, shieldW, shieldH)
      }

      const challenge = new ChallengeButton(this)
      challenge.setPos(w / 2 - challenge.getWidth() / 2, top + shieldH - challenge.getHeight() / 2)
      this.add(challenge)
    }

    for (const cl of classes) {
      const badge = HeroClasses.unlockedBy(cl)
      if (badge === null || Badges.isUnlocked(badge)) {
        continue
      }
      const unlock = new Group()
      unlock.visible = false
      this.add(unlock)
      this.locks.set(cl, unlock)

      const words = HeroClasses.def(cl).unlockText
      const text = PixelScene.createMultiline(words !== undefined ? Strings.words(words) : TXT_UNLOCK(), 9)
      text.maxWidth = Math.trunc(width)
      text.measure()

      let pos = bottom - BUTTON_HEIGHT + (BUTTON_HEIGHT - text.getHeight()) / 2
      for (const line of text.split()) {
        line.measure()
        line.hardlightColor(0xffff00)
        line.x = PixelScene.align(Camera.main, w / 2 - line.getWidth() / 2)
        line.y = PixelScene.align(Camera.main, pos)
        unlock.add(line)

        pos += line.getHeight()
      }
    }

    const btnExit = new ExitButton()
    btnExit.setPos(Camera.main.width - btnExit.getWidth(), 0)
    this.add(btnExit)

    StartScene.curClass = null
    this.updateClass(classes[PixelDungeon.lastClass()] ?? 'WARRIOR')

    this.fadeIn()

    Badges.loadingListener = () => {
      if (Game.getScene() === this) {
        PixelDungeon.switchNoFade(StartScene)
      }
    }
  }

  public override destroy(): void {
    Badges.saveGlobal()
    Badges.loadingListener = null

    super.destroy()
  }

  private updateClass(cl: HeroClass): void {
    if (StartScene.curClass === cl) {
      this.add(new WndClass(cl))
      return
    }

    if (StartScene.curClass !== null) {
      StartScene.shields.get(StartScene.curClass)?.highlight(false)
    }
    StartScene.curClass = cl
    StartScene.shields.get(cl)?.highlight(true)

    for (const [locked, unlock] of this.locks) {
      unlock.visible = locked === cl
    }
    if (!this.locks.has(cl)) {
      const info = GamesInProgress.check(StartScene.curClass)
      if (info !== null) {
        this.btnLoad.visible = true
        this.btnLoad.secondary(Utils.format(TXT_DPTH_LVL(), info.depth, info.level), info.challenges)

        this.btnNewGame.visible = true
        this.btnNewGame.secondary(TXT_ERASE(), false)

        const w = (Camera.main.width - GAP) / 2 - this.buttonX

        this.btnLoad.setRect(this.buttonX, this.buttonY, w, BUTTON_HEIGHT)
        this.btnNewGame.setRect(this.btnLoad.right() + GAP, this.buttonY, w, BUTTON_HEIGHT)
      } else {
        this.btnLoad.visible = false

        this.btnNewGame.visible = true
        this.btnNewGame.secondary(null, false)
        this.btnNewGame.setRect(
          this.buttonX,
          this.buttonY,
          Camera.main.width - this.buttonX * 2,
          BUTTON_HEIGHT,
        )
      }
    } else {
      this.btnLoad.visible = false
      this.btnNewGame.visible = false
    }
  }

  private startNewGame(): void {
    Dungeon.hero = null
    InterlevelScene.mode = 'DESCEND'

    // The intro scroll is shown once ever, before the first descent.
    if (PixelDungeon.intro()) {
      PixelDungeon.setIntro(false)
      Game.switchScene(IntroScene)
    } else {
      Game.switchScene(InterlevelScene)
    }
  }

  protected override onBackPressed(): void {
    PixelDungeon.switchNoFade(late.TitleScene)
  }
}

/** New Game / Load Game: a RedButton with a second, smaller line under it. */
class GameButton extends RedButton {
  private static readonly SECONDARY_COLOR_N = 0xcacfc2
  private static readonly SECONDARY_COLOR_H = 0xffff88

  private secondaryText!: BitmapText

  private readonly onClickHandler: () => void

  constructor(primary: string, onClick: () => void) {
    super(primary)

    this.onClickHandler = onClick
    this.secondaryText.setText('')
  }

  protected override createChildren(): void {
    super.createChildren()

    this.secondaryText = PixelScene.createText(null, 6)
    this.add(this.secondaryText)
  }

  protected override layout(): void {
    super.layout()

    if (this.secondaryText.getText().length > 0) {
      this.text.y = PixelScene.align(
        Camera.main,
        this.y + (this.height - this.text.getHeight() - this.secondaryText.baseLine()) / 2,
      )

      this.secondaryText.x = PixelScene.align(
        Camera.main,
        this.x + (this.width - this.secondaryText.getWidth()) / 2,
      )
      this.secondaryText.y = PixelScene.align(Camera.main, this.text.y + this.text.getHeight())
    } else {
      this.text.y = PixelScene.align(Camera.main, this.y + (this.height - this.text.baseLine()) / 2)
    }
  }

  public secondary(text: string | null, highlighted: boolean): void {
    this.secondaryText.setText(text ?? '')
    this.secondaryText.measure()

    this.secondaryText.hardlightColor(
      highlighted ? GameButton.SECONDARY_COLOR_H : GameButton.SECONDARY_COLOR_N,
    )
  }

  protected override onClick(): void {
    this.onClickHandler()
  }
}

/** One hero's portrait, dimmed until picked. */
class ClassShield extends Button {
  private static readonly MIN_BRIGHTNESS = 0.6

  private static readonly BASIC_NORMAL = 0x444444
  private static readonly BASIC_HIGHLIGHTED = 0xcacfc2

  private static readonly MASTERY_NORMAL = 0x666644
  private static readonly MASTERY_HIGHLIGHTED = 0xffff88

  private static readonly WIDTH = 24
  private static readonly HEIGHT = 28
  private static readonly SCALE = 2

  private readonly cl: HeroClass
  private readonly onPick: (cl: HeroClass) => void

  private avatar!: Image
  private nameText!: BitmapText
  private emitter!: Emitter

  private brightness = 0

  private normal = 0
  private highlighted = 0

  constructor(cl: HeroClass, onPick: (cl: HeroClass) => void) {
    super()

    this.cl = cl
    this.onPick = onPick

    this.avatar.frameRegion(
      HeroClasses.def(cl).avatar * ClassShield.WIDTH,
      0,
      ClassShield.WIDTH,
      ClassShield.HEIGHT,
    )
    this.avatar.scale.set(ClassShield.SCALE, ClassShield.SCALE)

    const mastery = HeroClasses.masteryBadge(cl)
    if (mastery !== null && Badges.isUnlocked(mastery)) {
      this.normal = ClassShield.MASTERY_NORMAL
      this.highlighted = ClassShield.MASTERY_HIGHLIGHTED
    } else {
      this.normal = ClassShield.BASIC_NORMAL
      this.highlighted = ClassShield.BASIC_HIGHLIGHTED
    }

    this.nameText.setText(HeroClasses.title(cl))
    this.nameText.measure()
    this.nameText.hardlightColor(this.normal)

    this.brightness = ClassShield.MIN_BRIGHTNESS
    this.updateBrightness()
  }

  protected override createChildren(): void {
    super.createChildren()

    this.avatar = new Image(Assets.AVATARS)
    this.add(this.avatar)

    this.nameText = PixelScene.createText(null, 9)
    this.add(this.nameText)

    this.emitter = new BitmaskEmitter(this.avatar)
    this.add(this.emitter)
  }

  protected override layout(): void {
    super.layout()

    this.avatar.x = PixelScene.align(Camera.main, this.x + (this.width - this.avatar.getWidth()) / 2)
    this.avatar.y = PixelScene.align(
      Camera.main,
      this.y + (this.height - this.avatar.getHeight() - this.nameText.getHeight()) / 2,
    )

    this.nameText.x = PixelScene.align(Camera.main, this.x + (this.width - this.nameText.getWidth()) / 2)
    this.nameText.y = this.avatar.y + this.avatar.getHeight() + ClassShield.SCALE
  }

  protected override onTouchDown(): void {
    this.emitter.revive()
    this.emitter.start(Speck.factory(Speck.LIGHT), 0.05, 7)

    Sample.INSTANCE.play(Assets.SND_CLICK, 1, 1, 1.2)
    this.onPick(this.cl)
  }

  public override update(): void {
    super.update()

    if (this.brightness < 1 && this.brightness > ClassShield.MIN_BRIGHTNESS) {
      this.brightness -= Game.elapsed
      if (this.brightness <= ClassShield.MIN_BRIGHTNESS) {
        this.brightness = ClassShield.MIN_BRIGHTNESS
      }
      this.updateBrightness()
    }
  }

  public highlight(value: boolean): void {
    if (value) {
      this.brightness = 1
      this.nameText.hardlightColor(this.highlighted)
    } else {
      // Just under 1, so `update` starts fading it back down.
      this.brightness = 0.999
      this.nameText.hardlightColor(this.normal)
    }

    this.updateBrightness()
  }

  private updateBrightness(): void {
    this.avatar.gm = this.avatar.bm = this.avatar.rm = this.avatar.am = this.brightness
  }
}

/** The shield toggle for challenges, locked until the game has been won. */
class ChallengeButton extends Button {
  private image!: Image
  private readonly scene: StartScene

  constructor(scene: StartScene) {
    super()

    this.scene = scene

    this.width = this.image.width
    this.height = this.image.height

    this.image.am = Badges.isUnlocked('VICTORY') ? 1 : 0.5
  }

  protected override createChildren(): void {
    super.createChildren()

    this.image = Icons.get(PixelDungeon.challenges() > 0 ? 'CHALLENGE_ON' : 'CHALLENGE_OFF')
    this.add(this.image)
  }

  protected override layout(): void {
    super.layout()

    this.image.x = PixelScene.align(Camera.main, this.x)
    this.image.y = PixelScene.align(Camera.main, this.y)
  }

  protected override onClick(): void {
    if (Badges.isUnlocked('VICTORY')) {
      const btn = this
      // Upstream subclasses WndChallenges inline so that closing it -- which
      // is what commits the ticked boxes -- also re-reads the icon.
      this.scene.add(
        new (class extends WndChallenges {
          public override onBackPressed(): void {
            super.onBackPressed()
            btn.refreshIcon()
          }
        })(PixelDungeon.challenges(), true),
      )
    } else {
      this.scene.add(new WndMessage(TXT_WIN_THE_GAME()))
    }
  }

  /** Re-reads the on/off icon after the challenges window has been closed. */
  public refreshIcon(): void {
    this.image.copy(Icons.get(PixelDungeon.challenges() > 0 ? 'CHALLENGE_ON' : 'CHALLENGE_OFF'))
  }

  protected override onTouchDown(): void {
    Sample.INSTANCE.play(Assets.SND_CLICK)
  }
}

/** Upstream builds this as an anonymous WndOptions overriding `onSelect`. */
class ConfirmNewGame extends WndOptions {
  private readonly onYes: () => void

  constructor(onYes: () => void) {
    super(TXT_REALLY(), TXT_WARNING(), TXT_YES(), TXT_NO())
    this.onYes = onYes
  }

  protected override onSelect(index: number): void {
    if (index === 0) {
      this.onYes()
    }
  }
}

// Dungeon.init reads curClass through `late`; see late.ts.
bindLate('StartScene', StartScene)
