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

import { Badges } from '@/pixeldungeon/Badges'
import { skipped } from '@/java/notPorted'
import { registerClass } from '@/java/registry'
import { Sample } from '@/watabou/noosa/audio/Sample'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Random } from '@/watabou/utils/Random'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Statistics } from '@/pixeldungeon/Statistics'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { bindLate } from '@/pixeldungeon/late'
import { Item } from './Item'

/** A pile of coins; picked up straight into the purse rather than the pack. */
export class Gold extends Item {
  private static readonly TXT_COLLECT = 'Collect gold coins to spend them later in a shop.'
  private static readonly TXT_INFO = 'A pile of %d gold coins. ' + Gold.TXT_COLLECT
  private static readonly TXT_INFO_1 = 'One gold coin. ' + Gold.TXT_COLLECT
  private static readonly TXT_VALUE = '%+d'

  constructor(value = 1) {
    super()

    this.name = 'gold'
    this.image = ItemSpriteSheet.GOLD
    this.stackable = true

    this.quantity = value
  }

  public override actions(_hero: Hero): string[] {
    return []
  }

  public override doPickUp(hero: Hero): boolean {
    Dungeon.gold += this.quantity
    Statistics.goldCollected += this.quantity
    Badges.validateGoldCollected()

    GameScene.pickUp(this)
    hero.sprite?.showStatus(CharSprite.NEUTRAL, Gold.TXT_VALUE, this.quantity)
    hero.spendAndNext(Item.TIME_TO_PICK_UP)

    Sample.INSTANCE.play(Assets.SND_GOLD, 1, 1, Random.FloatRange(0.9, 1.1))

    return true
  }

  public override isUpgradable(): boolean {
    return false
  }

  public override isIdentified(): boolean {
    return true
  }

  public override info(): string {
    switch (this.quantity) {
      case 0:
        return Gold.TXT_COLLECT
      case 1:
        return Gold.TXT_INFO_1
      default:
        return Utils.format(Gold.TXT_INFO, this.quantity)
    }
  }

  public override random(): Item {
    this.quantity = Random.IntBetween(20 + Dungeon.depth * 10, 40 + Dungeon.depth * 20)
    return this
  }

  private static readonly VALUE = 'value'

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(Gold.VALUE, this.quantity)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    this.quantity = bundle.getInt(Gold.VALUE)
  }
}

registerClass('com.watabou.pixeldungeon.items.Gold', Gold)

// WndBag builds and checks for Gold through `late`; see late.ts.
bindLate('Gold', Gold)
