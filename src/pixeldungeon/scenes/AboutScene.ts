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

import { BUILD_COMMIT, WEB_VERSION } from '@/version'
import { Game } from '@/watabou/noosa/Game'
import { text } from '@/pixeldungeon/content/Strings'
import type { Touch } from '@/watabou/input/Touchscreen'
import { Camera } from '@/watabou/noosa/Camera'
import { TouchArea } from '@/watabou/noosa/TouchArea'
import { PixelDungeon } from '@/pixeldungeon/PixelDungeon'
import { Flare } from '@/pixeldungeon/effects/Flare'
import { bindLate } from '@/pixeldungeon/late'
import { Archs } from '@/pixeldungeon/ui/Archs'
import { ExitButton } from '@/pixeldungeon/ui/ExitButton'
import { Icons } from '@/pixeldungeon/ui/Icons'
import { Window } from '@/pixeldungeon/ui/Window'
import { PixelScene } from './PixelScene'
import { TitleScene } from './TitleScene'

const TXT =
  'Code & graphics: Watabou\n' +
  'Music: Cube_Code\n\n' +
  "This game is inspired by Brian Walker's Brogue. " +
  "Try it on Windows, Mac OS or Linux - it's awesome! ;)\n\n" +
  'Please visit official website for additional info:'

const LNK = 'pixeldungeon.watabou.ru'

/** Web addition (PORTING.md, "Web platform"): what this is, under the original's credits. */
function portText(): string {
  const build = BUILD_COMMIT === '' ? '' : ` (${BUILD_COMMIT})`
  return text('scenes.AboutScene.TXT_PORT')
    .replace('%1$s', Game.version)
    .replace('%2$s', WEB_VERSION + build)
}

/** The credits, with a link to the original game's site. */
export class AboutScene extends PixelScene {
  public override create(): void {
    super.create()

    const text = PixelScene.createMultiline(TXT, 8)
    text.maxWidth = Math.min(Camera.main.width, 120)
    text.measure()
    this.add(text)

    text.x = PixelScene.align(Camera.main, (Camera.main.width - text.getWidth()) / 2)
    text.y = PixelScene.align(Camera.main, (Camera.main.height - text.getHeight()) / 2)

    const link = PixelScene.createMultiline(LNK, 8)
    link.maxWidth = Math.min(Camera.main.width, 120)
    link.measure()
    link.hardlightColor(Window.TITLE_COLOR)
    this.add(link)

    link.x = text.x
    link.y = text.y + text.getHeight()

    const port = PixelScene.createMultiline(portText(), 6)
    port.maxWidth = Math.min(Camera.main.width, 120)
    port.measure()
    port.hardlightColor(0x888888)
    port.x = text.x
    port.y = link.y + link.getHeight() + 6
    this.add(port)
    // The whole block, the port's lines with it, sits in the middle.
    const shift = PixelScene.align(Camera.main, (port.y + port.getHeight() - text.y - text.getHeight()) / 2)
    text.y -= shift
    link.y -= shift
    port.y -= shift

    const hotArea = new (class extends TouchArea {
      protected override onClick(_touch: Touch): void {
        // Upstream fires an Android VIEW intent. The web equivalent is a new
        // tab, opened only when the player taps the link.
        window.open(`http://${LNK}`, '_blank', 'noopener,noreferrer')
      }
    })(link)
    this.add(hotArea)

    const wata = Icons.get('WATA')
    wata.x = PixelScene.align(Camera.main, (Camera.main.width - wata.width) / 2)
    wata.y = text.y - wata.height - 8
    this.add(wata)

    const flare = new Flare(7, 64).flareColor(0x112233, true).show(wata, 0)
    flare.angularSpeed = +20

    const archs = new Archs()
    archs.setSize(Camera.main.width, Camera.main.height)
    this.addToBack(archs)

    const btnExit = new ExitButton()
    btnExit.setPos(Camera.main.width - btnExit.getWidth(), 0)
    this.add(btnExit)

    this.fadeIn()
  }

  protected override onBackPressed(): void {
    PixelDungeon.switchNoFade(TitleScene)
  }
}

bindLate('AboutScene', AboutScene)
