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
import { registerClass } from '@/java/registry'
import { skipped } from '@/java/notPorted'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Random } from '@/watabou/utils/Random'
import type { Callback } from '@/watabou/utils/misc'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { ResultDescriptions } from '@/pixeldungeon/ResultDescriptions'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Item } from '@/pixeldungeon/items/Item'
import { ScrollOfUpgrade } from '@/pixeldungeon/items/scrolls/ScrollOfUpgrade'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { GLog } from '@/pixeldungeon/utils/GLog'
import type { WndBagListener } from '@/pixeldungeon/windows/WndBag'
import { Wand } from './Wand'

/** The mage's starting wand: always known, and it can be spent to upgrade another. */
export class WandOfMagicMissile extends Wand {
  public static readonly AC_DISENCHANT = 'DISENCHANT'

  private static readonly TXT_SELECT_WAND = 'Select a wand to upgrade'

  private static readonly TXT_DISENCHANTED =
    'you disenchanted the Wand of Magic Missile and used its essence to upgrade your %s'

  private static readonly TIME_TO_DISENCHANT = 2

  private disenchantEquipped = false

  constructor() {
    super()

    this.name = 'Wand of Magic Missile'
    this.image = ItemSpriteSheet.WAND_MAGIC_MISSILE
  }

  public override actions(hero: Hero): string[] {
    const actions = super.actions(hero)
    if (this.getLevel() > 0) {
      actions.push(WandOfMagicMissile.AC_DISENCHANT)
    }
    return actions
  }

  protected override onZap(cell: number): void {
    const ch = Actor.findChar(cell)
    if (ch !== null) {
      const level = this.power()

      ch.damage(Random.IntBetween(1, 6 + level * 2), this)
      ch.sprite?.burst(0xff99ccff, Math.floor(level / 2) + 2)

      if (ch === (Item.curUser as unknown) && !ch.isAlive()) {
        Dungeon.fail(Utils.format(ResultDescriptions.WAND, this.name, Dungeon.depth))
        GLog.n('You killed yourself with your own Wand of Magic Missile...')
      }
    }
  }

  public override execute(hero: Hero, action: string = this.defaultAction): void {
    if (action === WandOfMagicMissile.AC_DISENCHANT) {
      if (hero.belongings.weapon === this) {
        this.disenchantEquipped = true
        hero.belongings.weapon = null
        this.updateQuickslot()
      } else {
        this.disenchantEquipped = false
        this.detach(hero.belongings.backpack)
      }

      Item.curUser = hero
      GameScene.selectItem(this.itemSelector, 'WAND', WandOfMagicMissile.TXT_SELECT_WAND)
    } else {
      super.execute(hero, action)
    }
  }

  protected override isKnown(): boolean {
    return true
  }

  public override setKnown(): void {}

  protected override initialCharges(): number {
    return 3
  }

  public override desc(): string {
    return 'This wand launches missiles of pure magical energy, dealing moderate damage to a target creature.'
  }

  private readonly itemSelector: WndBagListener = {
    onSelect: (item: Item | null): void => {
      const user = Item.curUser as Hero
      if (item !== null) {
        Sample.INSTANCE.play(Assets.SND_EVOKE)
        ScrollOfUpgrade.upgrade(user)
        Item.evoke(user)

        GLog.w(WandOfMagicMissile.TXT_DISENCHANTED, item.getName())

        item.upgrade()
        user.spendAndNext(WandOfMagicMissile.TIME_TO_DISENCHANT)

        Badges.validateItemLevelAquired(item)
      } else {
        if (this.disenchantEquipped) {
          user.belongings.weapon = this
          this.updateQuickslot()
        } else {
          this.collect(user.belongings.backpack)
        }
      }
    },
  }
}

registerClass('com.watabou.pixeldungeon.items.wands.WandOfMagicMissile', WandOfMagicMissile)
