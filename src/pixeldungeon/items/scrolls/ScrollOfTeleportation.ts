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
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Invisibility } from '@/pixeldungeon/actors/buffs/Invisibility'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Item } from '@/pixeldungeon/items/Item'
import { WandOfBlink } from '@/pixeldungeon/items/wands/WandOfBlink'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Scroll } from './Scroll'

export class ScrollOfTeleportation extends Scroll {
  public static readonly TXT_TELEPORTED =
    'In a blink of an eye you were teleported to another location of the level.'

  public static readonly TXT_NO_TELEPORT = 'Strong magic aura of this place prevents you from teleporting!'

  constructor() {
    super()
    this.name = 'Scroll of Teleportation'
  }

  protected override doRead(): void {
    Sample.INSTANCE.play(Assets.SND_READ)
    Invisibility.dispel()

    ScrollOfTeleportation.teleportHero(Item.curUser as Hero)
    this.setKnown()

    this.readAnimation()
  }

  public static teleportHero(hero: Hero): void {
    let count = 10
    let pos: number
    do {
      pos = Dungeon.level.randomRespawnCell()
      if (count-- <= 0) {
        break
      }
    } while (pos === -1)

    if (pos === -1) {
      GLog.w(ScrollOfTeleportation.TXT_NO_TELEPORT)
    } else {
      WandOfBlink.appear(hero, pos)
      Dungeon.level.press(pos, hero)
      Dungeon.observe()

      GLog.i(ScrollOfTeleportation.TXT_TELEPORTED)
    }
  }

  public override desc(): string {
    return (
      'The spell on this parchment instantly transports the reader ' +
      'to a random location on the dungeon level. It can be used ' +
      'to escape a dangerous situation, but the unlucky reader might ' +
      'find himself in an even more dangerous place.'
    )
  }

  public override price(): number {
    return this.isKnown() ? 40 * this.quantity : super.price()
  }
}

registerClass('com.watabou.pixeldungeon.items.scrolls.ScrollOfTeleportation', ScrollOfTeleportation)
