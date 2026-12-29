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

import { registerClass } from '@/java/registry'
import { toInt } from '@/java/lang'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Assets } from '@/pixeldungeon/Assets'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { Weapon } from '@/pixeldungeon/items/weapon/Weapon'
import { late } from '@/pixeldungeon/late'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { RedButton } from '@/pixeldungeon/ui/RedButton'
import { Window } from '@/pixeldungeon/ui/Window'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { IconTitle } from '@/pixeldungeon/windows/IconTitle'
import type { WndBagListener } from '@/pixeldungeon/windows/WndBag'
import { Item } from './Item'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_SELECT_WEAPON = (): string => text('items.Weightstone.TXT_SELECT_WEAPON')
const TXT_FAST = (): string => text('items.Weightstone.TXT_FAST')
const TXT_ACCURATE = (): string => text('items.Weightstone.TXT_ACCURATE')

const TIME_TO_APPLY = 2

const AC_APPLY = 'APPLY'

/** Balances a melee weapon for speed or for accuracy -- one or the other. */
export class Weightstone extends Item {
  constructor() {
    super()
    this.useDef('items.Weightstone')
  }

  public override actions(hero: Hero): string[] {
    const actions = super.actions(hero)
    actions.push(AC_APPLY)
    return actions
  }

  public override execute(hero: Hero, action: string): void {
    if (action !== AC_APPLY) {
      super.execute(hero, action)
      return
    }

    Item.curUser = hero
    // GameScene comes through `late`: it reaches the items.
    late.GameScene.selectItem(this.itemSelector, 'WEAPON', TXT_SELECT_WEAPON())
  }

  public override isUpgradable(): boolean {
    return false
  }

  public override isIdentified(): boolean {
    return true
  }

  /** Upstream private; WndBalance, its inner class there, calls it. */
  public apply(weapon: Weapon, forSpeed: boolean): void {
    const user = Item.curUser as Hero

    this.detach(user.belongings.backpack)

    // Balancing also mends it.
    weapon.fix()

    if (forSpeed) {
      weapon.imbue = 'SPEED'
      GLog.p(TXT_FAST(), weapon.getName())
    } else {
      weapon.imbue = 'ACCURACY'
      GLog.p(TXT_ACCURATE(), weapon.getName())
    }

    user.sprite?.operate(user.pos)
    Sample.INSTANCE.play(Assets.SND_MISS)

    user.spend(TIME_TO_APPLY)
    user.busy()
  }

  public override info(): string {
    return 'Using a weightstone, you can balance your melee weapon to increase its speed or accuracy.'
  }

  private readonly itemSelector: WndBagListener = {
    onSelect: (item: Item | null): void => {
      if (item !== null) {
        late.GameScene.show(new WndBalance(this, item as Weapon))
      }
    },
  }
}

const TXT_CHOICE = (): string => text('items.Weightstone.TXT_CHOICE')
const TXT_SPEED = (): string => text('items.Weightstone.TXT_SPEED')
const TXT_ACCURACY = (): string => text('items.Weightstone.TXT_ACCURACY')
const TXT_CANCEL = (): string => text('items.Weightstone.TXT_CANCEL')

const WIDTH = 120
const MARGIN = 2
const BUTTON_WIDTH = WIDTH - MARGIN * 2
const BUTTON_HEIGHT = 20

/**
 * Upstream `Weightstone.WndBalance`. It offers only the balance the weapon
 * does not already have.
 */
export class WndBalance extends Window {
  constructor(stone: Weightstone, weapon: Weapon) {
    super()

    const titlebar = IconTitle.of(weapon)
    titlebar.setRect(0, 0, WIDTH, 0)
    this.add(titlebar)

    // Upstream's field is spelled tfMesage.
    const tfMesage = PixelScene.createMultiline(Utils.format(TXT_CHOICE(), weapon.getName()), 8)
    tfMesage.maxWidth = WIDTH - MARGIN * 2
    tfMesage.measure()
    tfMesage.x = MARGIN
    tfMesage.y = titlebar.bottom() + MARGIN
    this.add(tfMesage)

    let pos = tfMesage.y + tfMesage.getHeight()

    const wnd = this

    if (weapon.imbue !== 'SPEED') {
      const btnSpeed = new (class extends RedButton {
        protected override onClick(): void {
          wnd.hide()
          stone.apply(weapon, true)
        }
      })(TXT_SPEED())
      btnSpeed.setRect(MARGIN, pos + MARGIN, BUTTON_WIDTH, BUTTON_HEIGHT)
      this.add(btnSpeed)
      pos = btnSpeed.bottom()
    }

    if (weapon.imbue !== 'ACCURACY') {
      const btnAccuracy = new (class extends RedButton {
        protected override onClick(): void {
          wnd.hide()
          stone.apply(weapon, false)
        }
      })(TXT_ACCURACY())
      btnAccuracy.setRect(MARGIN, pos + MARGIN, BUTTON_WIDTH, BUTTON_HEIGHT)
      this.add(btnAccuracy)
      pos = btnAccuracy.bottom()
    }

    const btnCancel = new (class extends RedButton {
      protected override onClick(): void {
        wnd.hide()
      }
    })(TXT_CANCEL())
    btnCancel.setRect(MARGIN, pos + MARGIN, BUTTON_WIDTH, BUTTON_HEIGHT)
    this.add(btnCancel)

    this.resize(WIDTH, toInt(btnCancel.bottom()) + MARGIN)
  }

  protected onSelect(_index: number): void {}
}

registerClass('com.watabou.pixeldungeon.items.Weightstone', Weightstone)
