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
import { Camera } from '@/watabou/noosa/Camera'
import { Game } from '@/watabou/noosa/Game'
import { Image } from '@/watabou/noosa/Image'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { ResultDescriptions } from '@/pixeldungeon/ResultDescriptions'
import { Flare } from '@/pixeldungeon/effects/Flare'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { bindLate } from '@/pixeldungeon/late'
import { RedButton } from '@/pixeldungeon/ui/RedButton'
import { InterlevelScene } from './InterlevelScene'
import { PixelScene } from './PixelScene'
import { RankingsScene } from './RankingsScene'
import { TitleScene } from './TitleScene'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_EXIT = (): string => text('scenes.AmuletScene.TXT_EXIT')
const TXT_STAY = (): string => text('scenes.AmuletScene.TXT_STAY')

const WIDTH = 120
const BTN_HEIGHT = 18
const SMALL_GAP = 2
const LARGE_GAP = 8

const TXT =
  'You finally hold it in your hands, the Amulet of Yendor. Using its power ' +
  'you can take over the world or bring peace and prosperity to people or whatever. ' +
  'Anyway, your life will change forever and this game will end here. ' +
  'Or you can stay a mere mortal a little longer.'

/**
 * The offer: end the game here, or go back down and keep playing.
 *
 * Shown with its text the first time the amulet is lifted, and without it
 * whenever the player chooses END THE GAME from the pack afterwards.
 */
export class AmuletScene extends PixelScene {
  public static noText = false

  private amulet!: Image

  public override create(): void {
    super.create()

    const amulet = new Image(Assets.AMULET)
    this.amulet = amulet
    this.add(amulet)

    const btnExit = new (class extends RedButton {
      protected override onClick(): void {
        Dungeon.win(ResultDescriptions.WIN)
        if (Dungeon.hero !== null) {
          Dungeon.deleteGame(Dungeon.hero.heroClass, true)
        }
        // Straight to the title when the player asked to end it; to the
        // rankings when the amulet ended it for them.
        Game.switchScene(AmuletScene.noText ? TitleScene : RankingsScene)
      }
    })(TXT_EXIT())
    btnExit.setSize(WIDTH, BTN_HEIGHT)
    this.add(btnExit)

    const scene = this
    const btnStay = new (class extends RedButton {
      protected override onClick(): void {
        scene.onBackPressed()
      }
    })(TXT_STAY())
    btnStay.setSize(WIDTH, BTN_HEIGHT)
    this.add(btnStay)

    if (AmuletScene.noText) {
      const height = amulet.height + LARGE_GAP + btnExit.getHeight() + SMALL_GAP + btnStay.getHeight()

      amulet.x = PixelScene.alignUI((Camera.main.width - amulet.width) / 2)
      amulet.y = PixelScene.alignUI((Camera.main.height - height) / 2)

      btnExit.setPos((Camera.main.width - btnExit.getWidth()) / 2, amulet.y + amulet.height + LARGE_GAP)
      btnStay.setPos(btnExit.left(), btnExit.bottom() + SMALL_GAP)
    } else {
      const text = PixelScene.createMultiline(TXT, 8)
      text.maxWidth = WIDTH
      text.measure()
      this.add(text)

      const height =
        amulet.height +
        LARGE_GAP +
        text.getHeight() +
        LARGE_GAP +
        btnExit.getHeight() +
        SMALL_GAP +
        btnStay.getHeight()

      amulet.x = PixelScene.alignUI((Camera.main.width - amulet.width) / 2)
      amulet.y = PixelScene.alignUI((Camera.main.height - height) / 2)

      text.x = PixelScene.alignUI((Camera.main.width - text.getWidth()) / 2)
      text.y = amulet.y + amulet.height + LARGE_GAP

      btnExit.setPos((Camera.main.width - btnExit.getWidth()) / 2, text.y + text.getHeight() + LARGE_GAP)
      btnStay.setPos(btnExit.left(), btnExit.bottom() + SMALL_GAP)
    }

    const flare = new Flare(8, 48).flareColor(0xffddbb, true).show(amulet, 0)
    flare.angularSpeed = +30

    this.fadeIn()
  }

  protected override onBackPressed(): void {
    // Not done yet: back down to where the amulet was found.
    InterlevelScene.mode = 'CONTINUE'
    Game.switchScene(InterlevelScene)
  }

  private timer = 0

  public override update(): void {
    super.update()

    // The odd star off the amulet while the offer stands.
    this.timer -= Game.elapsed
    if (this.timer < 0) {
      this.timer = VisualRandom.FloatRange(0.5, 5)
      const star = this.recycle(Speck) as Speck
      star.reset(0, this.amulet.x + 10.5, this.amulet.y + 5.5, Speck.DISCOVER)
      this.add(star)
    }
  }
}

bindLate('AmuletScene', AmuletScene)
