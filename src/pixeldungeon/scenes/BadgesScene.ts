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

import { VisualRandom } from '@/watabou/utils/VisualRandom'
import { toInt } from '@/java/lang'
import { Camera } from '@/watabou/noosa/Camera'
import { Game } from '@/watabou/noosa/Game'
import { Image } from '@/watabou/noosa/Image'
import { Music } from '@/watabou/noosa/audio/Music'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Button } from '@/watabou/noosa/ui/Button'
import { Assets } from '@/pixeldungeon/Assets'
import { Badges, type Badge } from '@/pixeldungeon/Badges'
import { PixelDungeon } from '@/pixeldungeon/PixelDungeon'
import { BadgeBanner } from '@/pixeldungeon/effects/BadgeBanner'
import { bindLate } from '@/pixeldungeon/late'
import { Archs } from '@/pixeldungeon/ui/Archs'
import { ExitButton } from '@/pixeldungeon/ui/ExitButton'
import { Window } from '@/pixeldungeon/ui/Window'
import { WndBadge } from '@/pixeldungeon/windows/WndBadge'
import { PixelScene } from './PixelScene'
import { TitleScene } from './TitleScene'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_TITLE = (): string => text('scenes.BadgesScene.TXT_TITLE')

/**
 * Every badge earned across every run, on a grid sized to fit 27-odd slots.
 * Slots past the end of the list show a padlock and do nothing.
 */
export class BadgesScene extends PixelScene {
  public override create(): void {
    super.create()

    Music.INSTANCE.play(Assets.THEME, true)
    Music.INSTANCE.volume(1)

    PixelScene.uiCamera.visible = false

    const w = Camera.main.width
    const h = Camera.main.height

    const archs = new Archs()
    archs.setSize(w, h)
    this.add(archs)

    const pw =
      toInt(Math.min(w, (PixelDungeon.landscape() ? PixelScene.MIN_WIDTH_L : PixelScene.MIN_WIDTH_P) * 3)) -
      16
    const ph =
      toInt(Math.min(h, (PixelDungeon.landscape() ? PixelScene.MIN_HEIGHT_L : PixelScene.MIN_HEIGHT_P) * 3)) -
      32

    // 27 is upstream's target slot count; the grid is squared off around it.
    let size = Math.sqrt((pw * ph) / 27)
    const nCols = toInt(Math.ceil(pw / size))
    const nRows = toInt(Math.ceil(ph / size))
    size = Math.min(pw / nCols, ph / nRows)

    const left = (w - size * nCols) / 2
    const top = (h - size * nRows) / 2

    const title = PixelScene.createText(TXT_TITLE(), 9)
    title.hardlightColor(Window.TITLE_COLOR)
    title.measure()
    title.x = PixelScene.align(Camera.main, (w - title.getWidth()) / 2)
    title.y = PixelScene.align(Camera.main, (top - title.baseLine()) / 2)
    this.add(title)

    Badges.loadGlobal()

    const badges = Badges.filtered(true)
    for (let i = 0; i < nRows; i++) {
      for (let j = 0; j < nCols; j++) {
        const index = i * nCols + j
        const b = index < badges.length ? badges[index] : null
        const button = new BadgeButton(b)
        button.setPos(
          left + j * size + (size - button.getWidth()) / 2,
          top + i * size + (size - button.getHeight()) / 2,
        )
        this.add(button)
      }
    }

    const btnExit = new ExitButton()
    btnExit.setPos(Camera.main.width - btnExit.getWidth(), 0)
    this.add(btnExit)

    this.fadeIn()

    // Badges load asynchronously upstream; when they arrive the scene is built
    // again so the new ones appear.
    Badges.loadingListener = (): void => {
      if (Game.getScene() === this) {
        PixelDungeon.switchNoFade(BadgesScene)
      }
    }
  }

  public override destroy(): void {
    Badges.saveGlobal()
    Badges.loadingListener = null

    super.destroy()
  }

  protected override onBackPressed(): void {
    PixelDungeon.switchNoFade(TitleScene)
  }
}

/** One slot in the grid: a badge, or a padlock where none has been earned. */
class BadgeButton extends Button {
  private readonly badge: Badge | null

  private icon: Image

  constructor(badge: Badge | null) {
    super()

    this.badge = badge
    this.active = badge !== null

    this.icon = badge !== null ? BadgeBanner.image(Badges.image(badge)) : new Image(Assets.LOCKED)
    this.add(this.icon)

    this.setSize(this.icon.getWidth(), this.icon.getHeight())
  }

  protected override layout(): void {
    super.layout()

    this.icon.x = PixelScene.align(Camera.main, this.x + (this.width - this.icon.getWidth()) / 2)
    this.icon.y = PixelScene.align(Camera.main, this.y + (this.height - this.icon.getHeight()) / 2)
  }

  public override update(): void {
    super.update()

    // Upstream reads badge.image here with no null check, and is safe because
    // Group.update skips inactive members and a locked slot is inactive. The
    // same holds here, but the check is cheap and says so out loud.
    if (this.badge !== null && VisualRandom.Float() < Game.elapsed * 0.1) {
      BadgeBanner.highlight(this.icon, Badges.image(this.badge))
    }
  }

  protected override onClick(): void {
    if (this.badge === null) {
      return
    }
    Sample.INSTANCE.play(Assets.SND_CLICK, 0.7, 0.7, 1.2)
    Game.getScene()?.add(new WndBadge(this.badge))
  }
}

bindLate('BadgesScene', BadgesScene)
