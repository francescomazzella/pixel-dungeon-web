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
import { BitmapText } from '@/watabou/noosa/BitmapText'
import { Camera } from '@/watabou/noosa/Camera'
import { ColorBlock } from '@/watabou/noosa/ColorBlock'
import { Game } from '@/watabou/noosa/Game'
import { Group } from '@/watabou/noosa/Group'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Button } from '@/watabou/noosa/ui/Button'
import { Assets } from '@/pixeldungeon/Assets'
import { Badges } from '@/pixeldungeon/Badges'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Statistics } from '@/pixeldungeon/Statistics'
import type { Item } from '@/pixeldungeon/items/Item'
import { bindLate } from '@/pixeldungeon/late'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { HeroSprite } from '@/pixeldungeon/sprites/HeroSprite'
import { BadgesList } from '@/pixeldungeon/ui/BadgesList'
import { ItemSlot } from '@/pixeldungeon/ui/ItemSlot'
import { QuickSlot } from '@/pixeldungeon/ui/QuickSlot'
import { RedButton } from '@/pixeldungeon/ui/RedButton'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { IconTitle } from './IconTitle'
import { WndChallenges } from './WndChallenges'
import { WndError } from './WndError'
import { WndItem } from './WndItem'
import { LabeledTab, WndTabbed, type Tab } from './WndTabbed'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_ERROR = (): string => text('windows.WndRanking.TXT_ERROR')

const TXT_STATS = (): string => text('windows.WndRanking.TXT_STATS')
const TXT_ITEMS = (): string => text('windows.WndRanking.TXT_ITEMS')
const TXT_BADGES = (): string => text('windows.WndRanking.TXT_BADGES')

const WIDTH = 112
const HEIGHT = 134

const TAB_WIDTH = 40

/**
 * A finished run, read back out of the detail file the rankings kept: its
 * hero's stats, what he was carrying, and the badges he earned.
 *
 * Upstream reads the file on a background thread and spins an hourglass until
 * it lands. There are no threads here and the read is synchronous, so the
 * window is built in its constructor and the spinner is gone with the wait.
 */
export class WndRanking extends WndTabbed {
  constructor(gameFile: string) {
    super()
    this.resize(WIDTH, HEIGHT)

    let failed = false
    try {
      Badges.loadGlobal()
      // A partial load: enough to describe the run, not to continue it.
      Dungeon.loadGameFile(gameFile)
    } catch {
      failed = true
    }

    if (failed) {
      this.hide()
      Game.getScene()?.add(new WndError(TXT_ERROR()))
      return
    }

    this.createControls()
  }

  private createControls(): void {
    const labels = [TXT_STATS(), TXT_ITEMS(), TXT_BADGES()]
    const pages: Group[] = [new StatsTab(), new ItemsTab(), new BadgesTab(this)]

    for (let i = 0; i < pages.length; i++) {
      this.add(pages[i])

      const tab: Tab = new RankingTab(this, labels[i], pages[i])
      tab.setSize(TAB_WIDTH, this.tabHeight())
      // addTab, not add: the port renames upstream's `add( Tab )` overload,
      // and it is what positions the tab, registers it, and calls select(false)
      // so its page starts hidden. Plain add() leaves all three pages drawn
      // over one another.
      this.addTab(tab)
    }

    this.selectIndex(0)
  }
}

/** A tab that shows and hides its page as it is selected. */
class RankingTab extends LabeledTab {
  private readonly page: Group

  // The port's Tab takes its owning window explicitly; upstream's inner class
  // had it implicitly.
  constructor(owner: WndTabbed, label: string, page: Group) {
    super(owner, label)
    this.page = page
  }

  public override select(value: boolean): void {
    super.select(value)
    this.page.visible = this.selected
    this.page.active = this.selected
  }
}

const GAP = 4

const TXT_TITLE = (): string => text('windows.WndRanking.TXT_TITLE')
const TXT_CHALLENGES = (): string => text('windows.WndRanking.TXT_CHALLENGES')
const TXT_HEALTH = (): string => text('windows.WndRanking.TXT_HEALTH')
const TXT_STR = (): string => text('windows.WndRanking.TXT_STR')
const TXT_DURATION = (): string => text('windows.WndRanking.TXT_DURATION')
const TXT_DEPTH = (): string => text('windows.WndRanking.TXT_DEPTH')
const TXT_ENEMIES = (): string => text('windows.WndRanking.TXT_ENEMIES')
const TXT_GOLD = (): string => text('windows.WndRanking.TXT_GOLD')
const TXT_FOOD = (): string => text('windows.WndRanking.TXT_FOOD')
const TXT_ALCHEMY = (): string => text('windows.WndRanking.TXT_ALCHEMY')
const TXT_ANKHS = (): string => text('windows.WndRanking.TXT_ANKHS')

class StatsTab extends Group {
  constructor() {
    super()

    const hero = Dungeon.hero
    if (hero === null) {
      return
    }

    const heroClass = hero.className()

    const title = new IconTitle()
    title.icon(HeroSprite.avatar(hero.heroClass, hero.tier()))
    title.label(Utils.format(TXT_TITLE(), hero.lvl, heroClass).toUpperCase())
    title.setRect(0, 0, WIDTH, 0)
    this.add(title)

    let pos = title.bottom()

    if (Dungeon.challenges > 0) {
      const btnCatalogus = new (class extends RedButton {
        protected override onClick(): void {
          Game.getScene()?.add(new WndChallenges(Dungeon.challenges, false))
        }
      })(TXT_CHALLENGES())
      btnCatalogus.setRect(0, pos + GAP, btnCatalogus.reqWidth() + 2, btnCatalogus.reqHeight() + 2)
      this.add(btnCatalogus)

      pos = btnCatalogus.bottom()
    }

    pos += GAP + GAP

    pos = StatsTab.statSlot(this, TXT_STR(), hero.STR.toString(), pos)
    pos = StatsTab.statSlot(this, TXT_HEALTH(), hero.HT.toString(), pos)

    pos += GAP

    pos = StatsTab.statSlot(this, TXT_DURATION(), toInt(Statistics.duration).toString(), pos)

    pos += GAP

    pos = StatsTab.statSlot(this, TXT_DEPTH(), Statistics.deepestFloor.toString(), pos)
    pos = StatsTab.statSlot(this, TXT_ENEMIES(), Statistics.enemiesSlain.toString(), pos)
    pos = StatsTab.statSlot(this, TXT_GOLD(), Statistics.goldCollected.toString(), pos)

    pos += GAP

    pos = StatsTab.statSlot(this, TXT_FOOD(), Statistics.foodEaten.toString(), pos)
    pos = StatsTab.statSlot(this, TXT_ALCHEMY(), Statistics.potionsCooked.toString(), pos)
    pos = StatsTab.statSlot(this, TXT_ANKHS(), Statistics.ankhsUsed.toString(), pos)
  }

  private static statSlot(parent: Group, label: string, value: string, pos: number): number {
    let txt = PixelScene.createText(label, 7)
    txt.y = pos
    parent.add(txt)

    txt = PixelScene.createText(value, 7)
    txt.measure()
    txt.x = PixelScene.align(Camera.main, WIDTH * 0.65)
    txt.y = pos
    parent.add(txt)

    return pos + GAP + txt.baseLine()
  }
}

class ItemsTab extends Group {
  private count = 0
  private pos = 0

  constructor() {
    super()

    const hero = Dungeon.hero
    if (hero === null) {
      return
    }

    const stuff = hero.belongings
    if (stuff.weapon !== null) {
      this.addItem(stuff.weapon)
    }
    if (stuff.armor !== null) {
      this.addItem(stuff.armor)
    }
    if (stuff.ring1 !== null) {
      this.addItem(stuff.ring1)
    }
    if (stuff.ring2 !== null) {
      this.addItem(stuff.ring2)
    }

    const primary = ItemsTab.getQuickslot(QuickSlot.primaryValue)
    const secondary = ItemsTab.getQuickslot(QuickSlot.secondaryValue)

    // With a full set of gear there is no room for two labelled rows, so the
    // quickslots go side by side without their names.
    if (this.count >= 4 && primary !== null && secondary !== null) {
      const size = ITEM_BUTTON_SIZE

      let slot = new ItemButton(primary)
      slot.setRect(0, this.pos, size, size)
      this.add(slot)

      slot = new ItemButton(secondary)
      slot.setRect(size + 1, this.pos, size, size)
      this.add(slot)
    } else {
      if (primary !== null) {
        this.addItem(primary)
      }
      if (secondary !== null) {
        this.addItem(secondary)
      }
    }
  }

  private addItem(item: Item): void {
    const slot = new LabelledItemButton(item)
    slot.setRect(0, this.pos, WIDTH, ITEM_BUTTON_SIZE)
    this.add(slot)

    this.pos += slot.getHeight() + 1
    this.count++
  }

  /** A quickslot holds either an item or an item *class*; both resolve here. */
  private static getQuickslot(value: unknown): Item | null {
    const hero = Dungeon.hero
    if (hero === null) {
      return null
    }

    if (typeof value === 'function') {
      return hero.belongings.getItem(value as never) ?? null
    }
    if (value !== null && typeof value === 'object') {
      const item = value as Item
      if (hero.belongings.backpack.contains(item)) {
        return item
      }
    }

    return null
  }
}

class BadgesTab extends Group {
  constructor(wnd: WndTabbed) {
    super()

    // The list scrolls with its own camera, which has to be the window's.
    this.camera = wnd.getCamera()

    const list = new BadgesList(false)
    this.add(list)

    list.setSize(WIDTH, HEIGHT)
  }
}

const ITEM_BUTTON_SIZE = 26

class ItemButton extends Button {
  protected item: Item

  protected slot!: ItemSlot
  private bg!: ColorBlock

  constructor(item: Item) {
    super()

    this.item = item

    this.slot.item(item)
    if (item.cursed && item.cursedKnown) {
      this.bg.ra = +0.2
      this.bg.ga = -0.1
    } else if (!item.isIdentified()) {
      this.bg.ra = 0.1
      this.bg.ba = 0.1
    }
  }

  protected override createChildren(): void {
    this.bg = new ColorBlock(ITEM_BUTTON_SIZE, ITEM_BUTTON_SIZE, 0xff4a4d44)
    this.add(this.bg)

    this.slot = new ItemSlot()
    this.add(this.slot)

    super.createChildren()
  }

  protected override layout(): void {
    this.bg.x = this.x
    this.bg.y = this.y

    this.slot.setRect(this.x, this.y, ITEM_BUTTON_SIZE, ITEM_BUTTON_SIZE)

    super.layout()
  }

  protected override onTouchDown(): void {
    this.bg.brightness(1.5)
    Sample.INSTANCE.play(Assets.SND_CLICK, 0.7, 0.7, 1.2)
  }

  protected override onTouchUp(): void {
    this.bg.brightness(1.0)
  }

  protected override onClick(): void {
    Game.getScene()?.add(new WndItem(null, this.item))
  }
}

/** The same button with the item's name beside it, truncated to fit. */
class LabelledItemButton extends ItemButton {
  private name!: BitmapText

  protected override createChildren(): void {
    super.createChildren()

    this.name = PixelScene.createText('?', 7)
    this.add(this.name)
  }

  protected override layout(): void {
    super.layout()

    this.name.x = this.slot.right() + 2
    this.name.y = this.y + (this.height - this.name.baseLine()) / 2

    let str = Utils.capitalize(this.item.toString())
    this.name.setText(str)
    this.name.measure()
    if (this.name.getWidth() > this.width - this.name.x) {
      do {
        str = str.substring(0, str.length - 1)
        this.name.setText(str + '...')
        this.name.measure()
      } while (this.name.getWidth() > this.width - this.name.x && str.length > 0)
    }
  }
}

bindLate('WndRanking', WndRanking)
