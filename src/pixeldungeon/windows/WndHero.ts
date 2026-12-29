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
import type { RectF } from '@/java/RectF'
import type { SmartTexture } from '@/watabou/gltextures/SmartTexture'
import { TextureCache } from '@/watabou/gltextures/TextureCache'
import { Group } from '@/watabou/noosa/Group'
import { Image } from '@/watabou/noosa/Image'
import { TextureFilm } from '@/watabou/noosa/TextureFilm'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Seed } from '@/pixeldungeon/Seed'
import { Statistics } from '@/pixeldungeon/Statistics'
import type { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { RedButton } from '@/pixeldungeon/ui/RedButton'
import { Window } from '@/pixeldungeon/ui/Window'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { LabeledTab, WndTabbed } from './WndTabbed'
import { WndCatalogus } from './WndCatalogus'
import { WndJournal } from './WndJournal'
import { text } from '@/pixeldungeon/content/Strings'

/**
 * The hero's stats and active buffs, in two tabs. Opened from the avatar, or by
 * examining the hero's own cell.
 */
export class WndHero extends WndTabbed {
  private static get TXT_STATS(): string {
    return text('windows.WndHero.TXT_STATS')
  }

  private static get TXT_BUFFS(): string {
    return text('windows.WndHero.TXT_BUFFS')
  }

  public static get TXT_EXP(): string {
    return text('windows.WndHero.TXT_EXP')
  }

  public static get TXT_STR(): string {
    return text('windows.WndHero.TXT_STR')
  }

  public static get TXT_HEALTH(): string {
    return text('windows.WndHero.TXT_HEALTH')
  }

  public static get TXT_GOLD(): string {
    return text('windows.WndHero.TXT_GOLD')
  }

  public static get TXT_DEPTH(): string {
    return text('windows.WndHero.TXT_DEPTH')
  }

  /** Web addition (PORTING.md, "Divergences"): the run's seed. */
  public static get TXT_SEED(): string {
    return text('windows.WndHero.TXT_SEED')
  }

  public static readonly WIDTH = 100
  private static readonly TAB_WIDTH = 40

  private stats: StatsTab
  private buffs: BuffsTab

  public readonly icons: SmartTexture
  public readonly film: TextureFilm

  constructor() {
    super()

    this.icons = TextureCache.get(Assets.BUFFS_LARGE)
    this.film = TextureFilm.grid(this.icons, 16, 16)

    const stats = (this.stats = new StatsTab(this))
    this.add(stats)

    const buffs = (this.buffs = new BuffsTab(this))
    this.add(buffs)

    // Upstream's two anonymous LabeledTabs, each showing its own page.
    this.addTab(
      new (class extends LabeledTab {
        public override select(value: boolean): void {
          super.select(value)
          stats.visible = stats.active = this.selected
        }
      })(this, WndHero.TXT_STATS),
    )
    this.addTab(
      new (class extends LabeledTab {
        public override select(value: boolean): void {
          super.select(value)
          buffs.visible = buffs.active = this.selected
        }
      })(this, WndHero.TXT_BUFFS),
    )
    for (const tab of this.tabs) {
      tab.setSize(WndHero.TAB_WIDTH, this.tabHeight())
    }

    this.resize(WndHero.WIDTH, toInt(Math.max(this.stats.height(), this.buffs.height())))

    this.selectIndex(0)
  }
}

class StatsTab extends Group {
  private static get TXT_TITLE(): string {
    return text('windows.WndHero.StatsTab.TXT_TITLE')
  }

  private static get TXT_CATALOGUS(): string {
    return text('windows.WndHero.StatsTab.TXT_CATALOGUS')
  }

  private static get TXT_JOURNAL(): string {
    return text('windows.WndHero.StatsTab.TXT_JOURNAL')
  }

  private static readonly GAP = 5

  private pos = 0

  constructor(wnd: WndHero) {
    super()

    const hero = Dungeon.hero as Hero

    const title = PixelScene.createText(
      Utils.format(StatsTab.TXT_TITLE, hero.lvl, hero.className()).toUpperCase(),
      9,
    )
    title.hardlightColor(Window.TITLE_COLOR)
    title.measure()
    this.add(title)

    const btnCatalogus = new (class extends RedButton {
      protected override onClick(): void {
        wnd.hide()
        GameScene.show(new WndCatalogus())
      }
    })(StatsTab.TXT_CATALOGUS)
    btnCatalogus.setRect(
      0,
      title.y + title.getHeight(),
      btnCatalogus.reqWidth() + 2,
      btnCatalogus.reqHeight() + 2,
    )
    this.add(btnCatalogus)

    const btnJournal = new (class extends RedButton {
      protected override onClick(): void {
        wnd.hide()
        GameScene.show(new WndJournal())
      }
    })(StatsTab.TXT_JOURNAL)
    btnJournal.setRect(
      btnCatalogus.right() + 1,
      btnCatalogus.top(),
      btnJournal.reqWidth() + 2,
      btnJournal.reqHeight() + 2,
    )
    this.add(btnJournal)

    this.pos = btnCatalogus.bottom() + StatsTab.GAP

    this.statSlot(WndHero.TXT_STR, hero.getSTR())
    this.statSlot(WndHero.TXT_HEALTH, hero.HP + '/' + hero.HT)
    this.statSlot(WndHero.TXT_EXP, hero.exp + '/' + hero.maxExp())

    this.pos += StatsTab.GAP

    this.statSlot(WndHero.TXT_GOLD, Statistics.goldCollected)
    this.statSlot(WndHero.TXT_DEPTH, Statistics.deepestFloor)
    this.statSlot(WndHero.TXT_SEED, Seed.toCode(Dungeon.seed))

    this.pos += StatsTab.GAP
  }

  /** Upstream `statSlot( String, String )` and `statSlot( String, int )`. */
  private statSlot(label: string, value: string | number): void {
    let txt = PixelScene.createText(label, 8)
    txt.y = this.pos
    this.add(txt)

    txt = PixelScene.createText(String(value), 8)
    txt.measure()
    txt.x = PixelScene.alignUI(WndHero.WIDTH * 0.65)
    txt.y = this.pos
    this.add(txt)

    this.pos += StatsTab.GAP + txt.baseLine()
  }

  public height(): number {
    return this.pos
  }
}

class BuffsTab extends Group {
  private static readonly GAP = 2

  private pos = 0

  private readonly wnd: WndHero

  constructor(wnd: WndHero) {
    super()

    this.wnd = wnd
    for (const buff of (Dungeon.hero as Hero).buffs()) {
      this.buffSlot(buff)
    }
  }

  private buffSlot(buff: Buff): void {
    const index = buff.icon()

    if (index !== BuffIndicator.NONE) {
      const icon = new Image(this.wnd.icons)
      icon.frame(this.wnd.film.get(index) as RectF)
      icon.y = this.pos
      this.add(icon)

      const txt = PixelScene.createText(buff.toString(), 8)
      txt.x = icon.width + BuffsTab.GAP
      txt.y = this.pos + toInt((icon.height - txt.baseLine()) / 2)
      this.add(txt)

      this.pos += BuffsTab.GAP + icon.height
    }
  }

  public height(): number {
    return this.pos
  }
}
