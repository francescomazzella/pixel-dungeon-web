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
import type { Touch } from '@/watabou/input/Touchscreen'
import { Game } from '@/watabou/noosa/Game'
import type { BitmapTextMultiline } from '@/watabou/noosa/BitmapTextMultiline'
import type { NinePatch } from '@/watabou/noosa/NinePatch'
import { TouchArea } from '@/watabou/noosa/TouchArea'
import { Chrome } from '@/pixeldungeon/Chrome'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { Window } from '@/pixeldungeon/ui/Window'

const WIDTH = 120
const MARGIN = 6

// The scroll's parchment, which the text is punched out of rather than drawn on.
const bgR = 0.77
const bgG = 0.73
const bgB = 0.62

export const ID_SEWERS = 0
export const ID_PRISON = 1
export const ID_CAVES = 2
export const ID_METROPOLIS = 3
export const ID_HALLS = 4

const CHAPTERS = new Map<number, string>([
  [
    ID_SEWERS,
    "The Dungeon lies right beneath the City, its upper levels actually constitute the City's sewer system. " +
      'Being nominally a part of the City, these levels are not that dangerous. No one will call it a safe place, ' +
      "but at least you won't need to deal with evil magic here.",
  ],
  [
    ID_PRISON,
    'Many years ago an underground prison was built here for the most dangerous criminals. At the time it seemed ' +
      'like a very clever idea, because this place indeed was very hard to escape. But soon dark miasma started to permeate ' +
      'from below, driving prisoners and guards insane. In the end the prison was abandoned, though some convicts ' +
      'were left locked up here.',
  ],
  [
    ID_CAVES,
    'The caves, which stretch down under the abandoned prison, are sparcely populated. They lie too deep to be exploited ' +
      'by the City and they are too poor in minerals to interest the dwarves. In the past there was a trade outpost ' +
      'somewhere here on the route between these two states, but it has perished since the decline of Dwarven Metropolis. ' +
      'Only omnipresent gnolls and subterranean animals dwell here now.',
  ],
  [
    ID_METROPOLIS,
    'Dwarven Metropolis was once the greatest of dwarven city-states. In its heyday the mechanized army of dwarves ' +
      'has successfully repelled the invasion of the old god and his demon army. But it is said, that the returning warriors ' +
      'have brought seeds of corruption with them, and that victory was the beginning of the end for the underground kingdom.',
  ],
  [
    ID_HALLS,
    'In the past these levels were the outskirts of Metropolis. After the costly victory in the war with the old god ' +
      'dwarves were too weakened to clear them of remaining demons. Gradually demons have tightened their grip on this place ' +
      "and now it's called Demon Halls.\n\n" +
      'Very few adventurers have ever descended this far...',
  ],
])

/**
 * A scroll of story text, dismissed by tapping anywhere on it.
 *
 * The text is drawn as a hole in the parchment rather than ink on it: the
 * additive channels carry the background colour and the multiply channels
 * subtract it, so the glyphs show whatever is behind the window.
 */
export class WndStory extends Window {
  private tf: BitmapTextMultiline

  private delay = 0

  constructor(text: string) {
    super(0, 0, Chrome.get('SCROLL') as NinePatch)

    const tf = PixelScene.createMultiline(text, 7)
    this.tf = tf
    tf.maxWidth = WIDTH - MARGIN * 2
    tf.measure()
    tf.ra = bgR
    tf.ga = bgG
    tf.ba = bgB
    tf.rm = -bgR
    tf.gm = -bgG
    tf.bm = -bgB
    tf.x = MARGIN
    this.add(tf)

    const wnd = this
    this.add(
      new (class extends TouchArea {
        protected override onClick(_touch: Touch): void {
          wnd.hide()
        }
      })(this.chromeBox()),
    )

    this.resize(toInt(tf.getWidth() + MARGIN * 2), toInt(Math.min(tf.getHeight(), 180)))
  }

  /** `chrome` is protected on Window; the TouchArea needs it as its target. */
  private chromeBox(): NinePatch {
    return this.chrome
  }

  public override update(): void {
    super.update()

    // A chapter card waits a beat before it appears, so it does not land on
    // the same frame as the level.
    if (this.delay > 0 && (this.delay -= Game.elapsed) <= 0) {
      this.setPartsVisible(true)
    }
  }

  private setPartsVisible(value: boolean): void {
    this.shadow.visible = value
    this.chrome.visible = value
    this.tf.visible = value
  }

  /** Shows a region's card the first time the hero arrives there, and once only. */
  public static showChapter(id: number): void {
    if (Dungeon.chapters.has(id)) {
      return
    }

    const text = CHAPTERS.get(id)
    if (text === undefined) {
      return
    }

    const wnd = new WndStory(text)
    wnd.delay = 0.6
    wnd.setPartsVisible(false)

    Game.getScene()?.add(wnd)

    Dungeon.chapters.add(id)
  }
}
