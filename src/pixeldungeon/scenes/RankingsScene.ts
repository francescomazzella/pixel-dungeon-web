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

import { skipped } from '@/java/notPorted'
import { toInt } from '@/java/lang'
import { BitmapText } from '@/watabou/noosa/BitmapText'
import type { BitmapTextMultiline } from '@/watabou/noosa/BitmapTextMultiline'
import { Camera } from '@/watabou/noosa/Camera'
import { Image } from '@/watabou/noosa/Image'
import { Music } from '@/watabou/noosa/audio/Music'
import { Button } from '@/watabou/noosa/ui/Button'
import { Assets } from '@/pixeldungeon/Assets'
import { PixelDungeon } from '@/pixeldungeon/PixelDungeon'
import { Rankings, type Record as RankingRecord } from '@/pixeldungeon/Rankings'
import { Flare } from '@/pixeldungeon/effects/Flare'
import { bindLate, late } from '@/pixeldungeon/late'
import { ItemSprite } from '@/pixeldungeon/sprites/ItemSprite'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { Archs } from '@/pixeldungeon/ui/Archs'
import { ExitButton } from '@/pixeldungeon/ui/ExitButton'
import { type Icon, Icons } from '@/pixeldungeon/ui/Icons'
import { Window } from '@/pixeldungeon/ui/Window'
import { WndError } from '@/pixeldungeon/windows/WndError'
import { WndRanking } from '@/pixeldungeon/windows/WndRanking'
import { PixelScene } from './PixelScene'
import { TitleScene } from './TitleScene'
import { text } from '@/pixeldungeon/content/Strings'

const DEFAULT_COLOR = 0xcccccc

const TXT_TITLE = (): string => text('scenes.RankingsScene.TXT_TITLE')
const TXT_TOTAL = (): string => text('scenes.RankingsScene.TXT_TOTAL')
const TXT_NO_GAMES = (): string => text('scenes.RankingsScene.TXT_NO_GAMES')

const TXT_NO_INFO = (): string => text('scenes.RankingsScene.TXT_NO_INFO')

const ROW_HEIGHT_L = 22
const ROW_HEIGHT_P = 28

const MAX_ROW_WIDTH = 180

const GAP = 4

/**
 * One finished run in the table: a tomb (or an amulet, if it was a win), the
 * place it took, how it ended, and the class that ended it. The most recent
 * run gets a slowly turning flare behind its tomb.
 *
 * Upstream this is `RankingsScene.Record`. It is renamed here because the name
 * is already taken twice over -- by `Rankings.Record`, which it displays, and
 * by TypeScript's own built-in `Record<K, V>`.
 */
class RecordButton extends Button {
  private static readonly GAP = 4

  private static readonly TEXT_WIN = 0xffff88
  private static readonly TEXT_LOSE = 0xcccccc
  private static readonly FLARE_WIN = 0x888866
  private static readonly FLARE_LOSE = 0x666666

  private readonly rec: RankingRecord

  private shield!: ItemSprite
  private flare: Flare | null = null
  private position!: BitmapText
  private desc!: BitmapTextMultiline
  private classIcon!: Image

  constructor(pos: number, latest: boolean, rec: RankingRecord) {
    super()

    this.rec = rec

    if (latest) {
      const flare = new Flare(6, 24)
      flare.angularSpeed = 90
      flare.setColor(rec.win ? RecordButton.FLARE_WIN : RecordButton.FLARE_LOSE)
      this.addToBack(flare)
      this.flare = flare
    }

    this.position.setText((pos + 1).toString())
    this.position.measure()

    this.desc.setText(rec.info)
    this.desc.measure()

    if (rec.win) {
      this.shield.view(ItemSpriteSheet.AMULET, null)
      this.position.hardlightColor(RecordButton.TEXT_WIN)
      this.desc.hardlightColor(RecordButton.TEXT_WIN)
    } else {
      this.position.hardlightColor(RecordButton.TEXT_LOSE)
      this.desc.hardlightColor(RecordButton.TEXT_LOSE)
    }

    this.classIcon.copy(Icons.get(late.HeroClasses.icon(rec.heroClass) as Icon))
  }

  protected override createChildren(): void {
    super.createChildren()

    this.shield = new ItemSprite(ItemSpriteSheet.TOMB, null)
    this.add(this.shield)

    this.position = new BitmapText('', PixelScene.font1x)
    this.add(this.position)

    this.desc = PixelScene.createMultiline('', 9)
    this.add(this.desc)

    this.classIcon = new Image()
    this.add(this.classIcon)
  }

  protected override layout(): void {
    super.layout()

    this.shield.x = this.x
    this.shield.y = this.y + (this.height - this.shield.getHeight()) / 2

    this.position.x = PixelScene.align(
      Camera.main,
      this.shield.x + (this.shield.getWidth() - this.position.getWidth()) / 2,
    )
    this.position.y = PixelScene.align(
      Camera.main,
      this.shield.y + (this.shield.getHeight() - this.position.getHeight()) / 2 + 1,
    )

    this.flare?.setPoint(this.shield.center())

    this.classIcon.x = PixelScene.align(Camera.main, this.x + this.width - this.classIcon.getWidth())
    this.classIcon.y = this.shield.y

    this.desc.x = this.shield.x + this.shield.getWidth() + RecordButton.GAP
    this.desc.maxWidth = toInt(this.classIcon.x - this.desc.x)
    this.desc.measure()
    this.desc.y = this.position.y + this.position.baseLine() - this.desc.baseLine()
  }

  protected override onClick(): void {
    if (this.rec.gameFile.length > 0) {
      this.parent?.add(new WndRanking(this.rec.gameFile))
    } else {
      // Upstream says the same for a run whose detail file has been dropped.
      this.parent?.add(new WndError(TXT_NO_INFO()))
    }
  }
}

/** The table of finished runs, reached from the title screen and from WndGame. */
export class RankingsScene extends PixelScene {
  private archs!: Archs

  public override create(): void {
    super.create()

    Music.INSTANCE.play(Assets.THEME, true)
    Music.INSTANCE.volume(1)

    PixelScene.uiCamera.visible = false

    const w = Camera.main.width
    const h = Camera.main.height

    this.archs = new Archs()
    this.archs.setSize(w, h)
    this.add(this.archs)

    Rankings.INSTANCE.load()
    const records = Rankings.INSTANCE.records ?? []

    if (records.length > 0) {
      const rowHeight = PixelDungeon.landscape() ? ROW_HEIGHT_L : ROW_HEIGHT_P

      const left = (w - Math.min(MAX_ROW_WIDTH, w)) / 2 + GAP
      const top = PixelScene.align(Camera.main, (h - rowHeight * records.length) / 2)

      const title = PixelScene.createText(TXT_TITLE(), 9)
      title.hardlightColor(Window.TITLE_COLOR)
      title.measure()
      title.x = PixelScene.align(Camera.main, (w - title.getWidth()) / 2)
      title.y = PixelScene.align(Camera.main, top - title.getHeight() - GAP)
      this.add(title)

      let pos = 0

      for (const rec of records) {
        const row = new RecordButton(pos, pos === Rankings.INSTANCE.lastRecord, rec)
        row.setRect(left, top + pos * rowHeight, w - left * 2, rowHeight)
        this.add(row)

        pos++
      }

      if (Rankings.INSTANCE.totalNumber >= Rankings.TABLE_SIZE) {
        const label = PixelScene.createText(TXT_TOTAL(), 8)
        label.hardlightColor(DEFAULT_COLOR)
        label.measure()
        this.add(label)

        const won = PixelScene.createText(Rankings.INSTANCE.wonNumber.toString(), 8)
        won.hardlightColor(Window.TITLE_COLOR)
        won.measure()
        this.add(won)

        const total = PixelScene.createText('/' + Rankings.INSTANCE.totalNumber, 8)
        total.hardlightColor(DEFAULT_COLOR)
        total.measure()
        this.add(total)

        const tw = label.getWidth() + won.getWidth() + total.getWidth()
        label.x = PixelScene.align(Camera.main, (w - tw) / 2)
        won.x = label.x + label.getWidth()
        total.x = won.x + won.getWidth()
        label.y = PixelScene.align(Camera.main, top + pos * rowHeight + GAP)
        won.y = label.y
        total.y = label.y
      }
    } else {
      const title = PixelScene.createText(TXT_NO_GAMES(), 8)
      title.hardlightColor(DEFAULT_COLOR)
      title.measure()
      title.x = PixelScene.align(Camera.main, (w - title.getWidth()) / 2)
      title.y = PixelScene.align(Camera.main, (h - title.getHeight()) / 2)
      this.add(title)
    }

    const btnExit = new ExitButton()
    btnExit.setPos(Camera.main.width - btnExit.getWidth(), 0)
    this.add(btnExit)

    this.fadeIn()
  }

  protected override onBackPressed(): void {
    PixelDungeon.switchNoFade(TitleScene)
  }
}

bindLate('RankingsScene', RankingsScene)
