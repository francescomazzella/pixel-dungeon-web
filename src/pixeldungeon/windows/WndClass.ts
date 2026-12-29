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
import { Group } from '@/watabou/noosa/Group'
import { Badges } from '@/pixeldungeon/Badges'
import { type HeroClass, HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { HeroSubClasses } from '@/pixeldungeon/actors/hero/HeroSubClass'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { HighlightedText } from '@/pixeldungeon/ui/HighlightedText'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { LabeledTab, WndTabbed } from './WndTabbed'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_MASTERY = (): string => text('windows.WndClass.TXT_MASTERY')

const WIDTH = 110

const TAB_WIDTH = 50

/**
 * Tapping the chosen hero again on the hero picker: the class's perks, and --
 * once it has been mastered -- its two ways of fighting.
 */
export class WndClass extends WndTabbed {
  private tabPerks: PerksTab
  private tabMastery: MasteryTab | null = null

  constructor(cl: HeroClass) {
    super()

    this.tabPerks = new PerksTab(cl)
    this.add(this.tabPerks)

    let tab = new RankingTab(this, Utils.capitalize(HeroClasses.title(cl)), this.tabPerks)
    tab.setSize(TAB_WIDTH, this.tabHeight())
    this.addTab(tab)

    if (Badges.isUnlocked(HeroClasses.masteryBadge(cl))) {
      this.tabMastery = new MasteryTab(cl)
      this.add(this.tabMastery)

      tab = new RankingTab(this, TXT_MASTERY(), this.tabMastery)
      tab.setSize(TAB_WIDTH, this.tabHeight())
      this.addTab(tab)

      this.resize(
        toInt(Math.max(this.tabPerks.width, this.tabMastery.width)),
        toInt(Math.max(this.tabPerks.height, this.tabMastery.height)),
      )
    } else {
      this.resize(toInt(this.tabPerks.width), toInt(this.tabPerks.height))
    }

    this.selectIndex(0)
  }
}

/** A tab that shows its own page. */
class RankingTab extends LabeledTab {
  private page: Group | null = null

  constructor(owner: WndTabbed, label: string, page: Group) {
    super(owner, label)
    this.page = page
  }

  public override select(value: boolean): void {
    super.select(value)
    // Upstream guards against a missing page; every tab here has one.
    if (this.page !== null) {
      this.page.visible = this.page.active = this.selected
    }
  }
}

const MARGIN = 4
const GAP = 4

const DOT = '\u007F'

/** The class's perks, one dotted paragraph each. */
class PerksTab extends Group {
  public height = 0
  public width = 0

  constructor(cl: HeroClass) {
    super()

    let dotWidth = 0

    const items = HeroClasses.perks(cl)
    let pos = MARGIN

    for (let i = 0; i < items.length; i++) {
      if (i > 0) {
        pos += GAP
      }

      const dot = PixelScene.createText(DOT, 6)
      dot.x = MARGIN
      dot.y = pos
      if (dotWidth === 0) {
        dot.measure()
        dotWidth = dot.getWidth()
      }
      this.add(dot)

      const item = PixelScene.createMultiline(items[i], 6)
      item.x = dot.x + dotWidth
      item.y = pos
      item.maxWidth = toInt(WIDTH - MARGIN * 2 - dotWidth)
      item.measure()
      this.add(item)

      pos += item.getHeight()
      const w = item.getWidth()
      if (w > this.width) {
        this.width = w
      }
    }

    this.width += MARGIN + dotWidth
    this.height = pos + MARGIN
  }
}

/** The class's two subclasses, described. */
class MasteryTab extends Group {
  public height = 0
  public width = 0

  constructor(cl: HeroClass) {
    super()

    let message = ''
    switch (cl) {
      case 'WARRIOR':
        message = HeroSubClasses.desc('GLADIATOR') + '\n\n' + HeroSubClasses.desc('BERSERKER')
        break
      case 'MAGE':
        message = HeroSubClasses.desc('BATTLEMAGE') + '\n\n' + HeroSubClasses.desc('WARLOCK')
        break
      case 'ROGUE':
        message = HeroSubClasses.desc('FREERUNNER') + '\n\n' + HeroSubClasses.desc('ASSASSIN')
        break
      case 'HUNTRESS':
        message = HeroSubClasses.desc('SNIPER') + '\n\n' + HeroSubClasses.desc('WARDEN')
        break
    }

    const text = new HighlightedText(6)
    text.text(message, WIDTH - MARGIN * 2)
    text.setPos(MARGIN, MARGIN)
    this.add(text)

    this.height = text.bottom() + MARGIN
    this.width = text.right() + MARGIN
  }
}
