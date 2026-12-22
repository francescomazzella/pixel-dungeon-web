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
import { bindLate } from '@/pixeldungeon/late'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Random } from '@/watabou/utils/Random'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Blindness } from '@/pixeldungeon/actors/buffs/Blindness'
import { Invisibility } from '@/pixeldungeon/actors/buffs/Invisibility'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { Item } from '@/pixeldungeon/items/Item'
import { late } from '@/pixeldungeon/late'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import type { HeroSprite } from '@/pixeldungeon/sprites/HeroSprite'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { GLog } from '@/pixeldungeon/utils/GLog'

/**
 * Not a Scroll upstream either: a one-off item that reads like one and is
 * always identified. It asks Bestiary about bosses through `late`, as Char
 * does, since Bestiary imports every mob.
 */
export class ScrollOfWipeOut extends Item {
  private static readonly TXT_BLINDED = "You can't read a scroll while blinded"

  public static readonly AC_READ = 'READ'

  protected static readonly TIME_TO_READ = 1

  constructor() {
    super()
    this.name = 'Scroll of Wipe Out'
    this.image = ItemSpriteSheet.SCROLL_WIPE_OUT

    this.stackable = true
    this.defaultAction = ScrollOfWipeOut.AC_READ
  }

  public override actions(hero: Hero): string[] {
    const actions = super.actions(hero)
    actions.push(ScrollOfWipeOut.AC_READ)
    return actions
  }

  public override execute(hero: Hero, action: string = this.defaultAction): void {
    if (action === ScrollOfWipeOut.AC_READ) {
      if (hero.buff(Blindness) !== null) {
        GLog.w(ScrollOfWipeOut.TXT_BLINDED)
      } else {
        Item.curUser = hero
        Item.curItem = this.detach(hero.belongings.backpack)
        this.doRead()
      }
    } else {
      super.execute(hero, action)
    }
  }

  private doRead(): void {
    GameScene.flash(0xff6644)

    Invisibility.dispel()

    for (const mob of [...Dungeon.level.mobs]) {
      if (!late.Bestiary.isBoss(mob)) {
        Sample.INSTANCE.play(Assets.SND_CURSED, 0.3, 0.3, Random.FloatRange(0.6, 0.9))
        mob.die(this)
      }
    }

    for (const heap of Dungeon.level.heaps.values()) {
      switch (heap.type) {
        case 'FOR_SALE':
          heap.type = 'HEAP'
          if (Dungeon.visible[heap.pos]) {
            CellEmitter.center(heap.pos)?.burst(Speck.factory(Speck.COIN), 2)
          }
          break
        case 'MIMIC':
          heap.type = 'HEAP'
          heap.sprite?.link()
          Sample.INSTANCE.play(Assets.SND_CURSED, 0.3, 0.3, Random.FloatRange(0.6, 0.9))
          break
        default:
      }
    }

    const user = Item.curUser as Hero
    user.spend(ScrollOfWipeOut.TIME_TO_READ)
    user.busy()
    ;(user.sprite as HeroSprite | null)?.read()
  }

  public override isUpgradable(): boolean {
    return false
  }

  public override isIdentified(): boolean {
    return true
  }

  public override desc(): string {
    return (
      'Read this scroll to unleash the wrath of the dungeon spirits, killing everything on the current level. ' +
      'Well, almost everything. Some of the more powerful creatures may be not affected.'
    )
  }

  public override price(): number {
    return 100 * this.quantity
  }
}

registerClass('com.watabou.pixeldungeon.items.scrolls.ScrollOfWipeOut', ScrollOfWipeOut)
bindLate('ScrollOfWipeOut', ScrollOfWipeOut)
