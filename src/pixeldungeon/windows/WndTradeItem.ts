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
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { EquipableItem } from '@/pixeldungeon/items/EquipableItem'
import { Gold } from '@/pixeldungeon/items/Gold'
import { Heap } from '@/pixeldungeon/items/Heap'
import type { Item } from '@/pixeldungeon/items/Item'
import { Haggling } from '@/pixeldungeon/items/rings/RingOfHaggler'
import { bindLate, late } from '@/pixeldungeon/late'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { ItemSprite } from '@/pixeldungeon/sprites/ItemSprite'
import { ItemSlot } from '@/pixeldungeon/ui/ItemSlot'
import { RedButton } from '@/pixeldungeon/ui/RedButton'
import { Window } from '@/pixeldungeon/ui/Window'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { IconTitle } from './IconTitle'
import type { WndBag } from './WndBag'
import { text } from '@/pixeldungeon/content/Strings'

const GAP = 2
const WIDTH = 120
const BTN_HEIGHT = 16

const TXT_SALE = (): string => text('windows.WndTradeItem.TXT_SALE')
const TXT_BUY = (): string => text('windows.WndTradeItem.TXT_BUY')
const TXT_SELL = (): string => text('windows.WndTradeItem.TXT_SELL')
const TXT_SELL_1 = (): string => text('windows.WndTradeItem.TXT_SELL_1')
const TXT_SELL_ALL = (): string => text('windows.WndTradeItem.TXT_SELL_ALL')
const TXT_CANCEL = (): string => text('windows.WndTradeItem.TXT_CANCEL')
const TXT_SOLD = (): string => text('windows.WndTradeItem.TXT_SOLD')
const TXT_BOUGHT = (): string => text('windows.WndTradeItem.TXT_BOUGHT')

/**
 * Buying from a shop's floor, or selling to its keeper.
 *
 * Upstream has two constructors, `( Item, WndBag )` to sell and
 * `( Heap, boolean )` to buy; this one tells them apart by its first argument,
 * so every call site reads as upstream's does.
 */
export class WndTradeItem extends Window {
  private owner: WndBag | null = null

  constructor(item: Item, owner: WndBag | null)
  constructor(heap: Heap, canBuy: boolean)
  constructor(subject: Item | Heap, second: WndBag | null | boolean) {
    super()

    if (subject instanceof Heap) {
      this.forSale(subject, second as boolean)
    } else {
      this.owner = second as WndBag | null
      this.toSell(subject)
    }
  }

  /** Upstream `WndTradeItem( Item, WndBag )`: one item from the pack, offered for sale. */
  private toSell(item: Item): void {
    let pos = this.createDescription(item, false)

    const wnd = this

    if (item.getQuantity() === 1) {
      const btnSell = new (class extends RedButton {
        protected override onClick(): void {
          WndTradeItem.sell(item)
          wnd.hide()
        }
      })(Utils.format(TXT_SELL(), item.price()))
      btnSell.setRect(0, pos + GAP, WIDTH, BTN_HEIGHT)
      this.add(btnSell)

      pos = btnSell.bottom()
    } else {
      const priceAll = item.price()

      const btnSell1 = new (class extends RedButton {
        protected override onClick(): void {
          WndTradeItem.sellOne(item)
          wnd.hide()
        }
      })(Utils.format(TXT_SELL_1(), toInt(priceAll / item.getQuantity())))
      btnSell1.setRect(0, pos + GAP, WIDTH, BTN_HEIGHT)
      this.add(btnSell1)

      const btnSellAll = new (class extends RedButton {
        protected override onClick(): void {
          WndTradeItem.sell(item)
          wnd.hide()
        }
      })(Utils.format(TXT_SELL_ALL(), priceAll))
      btnSellAll.setRect(0, btnSell1.bottom() + GAP, WIDTH, BTN_HEIGHT)
      this.add(btnSellAll)

      pos = btnSellAll.bottom()
    }

    const btnCancel = new (class extends RedButton {
      protected override onClick(): void {
        wnd.hide()
      }
    })(TXT_CANCEL())
    btnCancel.setRect(0, pos + GAP, WIDTH, BTN_HEIGHT)
    this.add(btnCancel)

    this.resize(WIDTH, toInt(btnCancel.bottom()))
  }

  /** Upstream `WndTradeItem( Heap, boolean )`: a ware on the shop floor. */
  private forSale(heap: Heap, canBuy: boolean): void {
    const item = heap.peek()
    if (item === null) {
      return
    }

    const pos = this.createDescription(item, true)

    // Looking from afar shows the price without the means to pay it.
    if (!canBuy) {
      this.resize(WIDTH, toInt(pos))
      return
    }

    const price = WndTradeItem.price(item)
    const wnd = this

    const btnBuy = new (class extends RedButton {
      protected override onClick(): void {
        wnd.hide()
        WndTradeItem.buy(heap)
      }
    })(Utils.format(TXT_BUY(), price))
    btnBuy.setRect(0, pos + GAP, WIDTH, BTN_HEIGHT)
    btnBuy.enable(price <= Dungeon.gold)
    this.add(btnBuy)

    const btnCancel = new (class extends RedButton {
      protected override onClick(): void {
        wnd.hide()
      }
    })(TXT_CANCEL())
    btnCancel.setRect(0, btnBuy.bottom() + GAP, WIDTH, BTN_HEIGHT)
    this.add(btnCancel)

    this.resize(WIDTH, toInt(btnCancel.bottom()))
  }

  /** After a sale the bag it came from is reopened, fresh, for the next. */
  public override hide(): void {
    super.hide()

    if (this.owner !== null) {
      this.owner.hide()
      // Shopkeeper comes through `late`: its sell() opens this window.
      late.Shopkeeper.sell()
    }
  }

  private createDescription(item: Item, forSale: boolean): number {
    const titlebar = new IconTitle()
    titlebar.icon(new ItemSprite(item.getImage(), item.glowing()))
    titlebar.label(
      forSale
        ? Utils.format(TXT_SALE(), item.toString(), WndTradeItem.price(item))
        : Utils.capitalize(item.toString()),
    )
    titlebar.setRect(0, 0, WIDTH, 0)
    this.add(titlebar)

    if (item.levelKnown) {
      if (item.getLevel() < 0) {
        titlebar.color(ItemSlot.DEGRADED)
      } else if (item.getLevel() > 0) {
        titlebar.color(item.isBroken() ? ItemSlot.WARNING : ItemSlot.UPGRADED)
      }
    }

    const info = PixelScene.createMultiline(item.info(), 6)
    info.maxWidth = WIDTH
    info.measure()
    info.x = titlebar.left()
    info.y = titlebar.bottom() + GAP
    this.add(info)

    return info.y + info.getHeight()
  }

  /**
   * Upstream's sell, sellOne, buy and price are private instance methods.
   * None touches the window, so they are static here -- and public, so the
   * trade can be tested without laying a window out.
   */
  public static sell(item: Item): void {
    const hero = Dungeon.hero as Hero

    // An equipped item has to come off first -- and a cursed one will not.
    if (item.isEquipped(hero) && !(item as EquipableItem).doUnequip(hero, false)) {
      return
    }
    item.detachAll(hero.belongings.backpack)

    const price = item.price()
    new Gold(price).doPickUp(hero)
    GLog.i(TXT_SOLD(), item.getName(), price)
  }

  public static sellOne(item: Item): void {
    if (item.getQuantity() <= 1) {
      WndTradeItem.sell(item)
      return
    }

    const hero = Dungeon.hero as Hero
    const one = item.detach(hero.belongings.backpack)
    if (one === null) {
      return
    }

    const price = one.price()
    new Gold(price).doPickUp(hero)
    GLog.i(TXT_SOLD(), one.getName(), price)
  }

  /**
   * Five times what he would pay, and more the deeper the shop. A ring of
   * haggler halves it. Both divisions are Java's integer ones.
   */
  public static price(item: Item): number {
    let price = item.price() * 5 * (toInt(Dungeon.depth / 5) + 1)
    if ((Dungeon.hero as Hero).buff(Haggling) !== null && price >= 2) {
      price = toInt(price / 2)
    }
    return price
  }

  public static buy(heap: Heap): void {
    const hero = Dungeon.hero as Hero

    const item = heap.pickUp()
    const price = WndTradeItem.price(item)
    Dungeon.gold -= price

    GLog.i(TXT_BOUGHT(), item.getName(), price)

    if (!item.doPickUp(hero)) {
      Dungeon.level.drop(item, heap.pos).sprite?.drop()
    }
  }
}

bindLate('WndTradeItem', WndTradeItem)
