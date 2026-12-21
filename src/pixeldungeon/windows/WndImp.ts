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
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { Imp } from '@/pixeldungeon/actors/mobs/npcs/Imp'
import type { Item } from '@/pixeldungeon/items/Item'
import type { DwarfToken } from '@/pixeldungeon/items/quest/DwarfToken'
import { late } from '@/pixeldungeon/late'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { ItemSprite } from '@/pixeldungeon/sprites/ItemSprite'
import { RedButton } from '@/pixeldungeon/ui/RedButton'
import { Window } from '@/pixeldungeon/ui/Window'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { IconTitle } from './IconTitle'

const TXT_MESSAGE =
  'Oh yes! You are my hero!\n' +
  "Regarding your reward, I don't have cash with me right now, but I have something better for you. " +
  "This is my family heirloom ring: my granddad took it off a dead paladin's finger."
const TXT_REWARD = 'Take the ring'

const WIDTH = 120
const BTN_HEIGHT = 20
const GAP = 2

/** The imp's payment for the tokens: his heirloom ring. */
export class WndImp extends Window {
  constructor(imp: Imp, tokens: DwarfToken) {
    super()

    const titlebar = new IconTitle()
    titlebar.icon(new ItemSprite(tokens.getImage(), null))
    titlebar.label(Utils.capitalize(tokens.toString()))
    titlebar.setRect(0, 0, WIDTH, 0)
    this.add(titlebar)

    const message = PixelScene.createMultiline(TXT_MESSAGE, 6)
    message.maxWidth = WIDTH
    message.measure()
    message.y = titlebar.bottom() + GAP
    this.add(message)

    const wnd = this
    const btnReward = new (class extends RedButton {
      protected override onClick(): void {
        // Imp.Quest comes through `late`: the imp reaches this window.
        const reward = late.Imp.Quest.reward
        if (reward !== null) {
          wnd.takeReward(imp, tokens, reward)
        }
      }
    })(TXT_REWARD)
    btnReward.setRect(0, message.y + message.getHeight() + GAP, WIDTH, BTN_HEIGHT)
    this.add(btnReward)

    this.resize(WIDTH, toInt(btnReward.bottom()))
  }

  private takeReward(imp: Imp, tokens: DwarfToken, reward: Item): void {
    this.hide()

    const hero = Dungeon.hero
    if (hero === null) {
      return
    }

    tokens.detachAll(hero.belongings.backpack)

    reward.identify()
    if (reward.doPickUp(hero)) {
      GLog.i(Hero.TXT_YOU_NOW_HAVE, reward.getName())
    } else {
      Dungeon.level.drop(reward, imp.pos).sprite?.drop()
    }

    imp.flee()
    late.Imp.Quest.complete()
  }
}
