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
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { ElmoParticle } from '@/pixeldungeon/effects/particles/ElmoParticle'
import type { Item } from '@/pixeldungeon/items/Item'
import { bindLate, late } from '@/pixeldungeon/late'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { ShopkeeperSprite } from '@/pixeldungeon/sprites/ShopkeeperSprite'
import type { WndBag, WndBagListener } from '@/pixeldungeon/windows/WndBag'
import { NPC } from './NPC'

/**
 * Keeps the shop on every fifth floor. He buys whatever the hero offers --
 * and the moment anything harms him, he flees and takes his wares with him.
 */
export class Shopkeeper extends NPC {
  constructor() {
    super()

    this.name = 'shopkeeper'
    this.spriteClass = ShopkeeperSprite
  }

  /** He only ever watches the hero. */
  public override act(): boolean {
    this.throwItem()

    const hero = Dungeon.hero
    if (hero !== null) {
      this.sprite?.turnTo(this.pos, hero.pos)
    }
    this.spend(Actor.TICK)
    return true
  }

  public override damage(_dmg: number, _src: unknown): void {
    this.flee()
  }

  public override add(_buff: Buff): void {
    this.flee()
  }

  /** Gone in a puff -- and every ware still for sale goes with him. */
  protected flee(): void {
    this.burnWares()

    this.destroy()
    this.sprite?.killAndErase()

    CellEmitter.get(this.pos)?.burst(ElmoParticle.FACTORY, 6)
  }

  /** The half of flee() the imp shopkeeper shares; upstream repeats it in each. */
  protected burnWares(): void {
    for (const heap of Dungeon.level.heaps.values()) {
      if (heap.type === 'FOR_SALE') {
        CellEmitter.get(heap.pos)?.burst(ElmoParticle.FACTORY, 4)
        heap.destroy()
      }
    }
  }

  public override reset(): boolean {
    return true
  }

  public override description(): string {
    return (
      'This stout guy looks more appropriate for a trade district in some large city ' +
      'than for a dungeon. His prices explain why he prefers to do business here.'
    )
  }

  /** Opens the hero's bag on what can be sold. */
  public static sell(): WndBag {
    return GameScene.selectItem(itemSelector, 'FOR_SALE', 'Select an item to sell')
  }

  public override interact(): void {
    Shopkeeper.sell()
  }
}

/**
 * Picking an item opens its trade window over a fresh sell bag, so that
 * after one sale the bag is there for the next.
 */
const itemSelector: WndBagListener = {
  onSelect(item: Item | null): void {
    if (item !== null) {
      const parentWnd = Shopkeeper.sell()
      // WndTradeItem comes through `late`: it reaches the shopkeeper's sell().
      GameScene.show(new late.WndTradeItem(item, parentWnd))
    }
  },
}

registerClass('com.watabou.pixeldungeon.actors.mobs.npcs.Shopkeeper', Shopkeeper)
bindLate('Shopkeeper', Shopkeeper)
