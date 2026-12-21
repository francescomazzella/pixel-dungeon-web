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
import { Speck } from '@/pixeldungeon/effects/Speck'
import { bindLate } from '@/pixeldungeon/late'
import { ImpSprite } from '@/pixeldungeon/sprites/ImpSprite'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Shopkeeper } from './Shopkeeper'

const TXT_GREETINGS = 'Hello, friend!'

/** The imp, paid and in business on the last shop floor. */
export class ImpShopkeeper extends Shopkeeper {
  private seenBefore = false

  constructor() {
    super()

    this.name = 'ambitious imp'
    this.spriteClass = ImpSprite
  }

  /** Greets the hero once, the first time he sees him. */
  public override act(): boolean {
    if (!this.seenBefore && Dungeon.visible[this.pos]) {
      this.yell(Utils.format(TXT_GREETINGS))
      this.seenBefore = true
    }
    return super.act()
  }

  /** As the shopkeeper's, but he goes in the imp's puff of smoke. */
  protected override flee(): void {
    this.burnWares()

    this.destroy()

    this.sprite?.emitter()?.burst(Speck.factory(Speck.WOOL), 15)
    this.sprite?.killAndErase()
  }

  public override description(): string {
    return (
      'Imps are lesser demons. They are notable for neither their strength nor their magic talent. ' +
      'But they are quite smart and sociable, and many of imps prefer to live and do business among non-demons.'
    )
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.npcs.ImpShopkeeper', ImpShopkeeper)
bindLate('ImpShopkeeper', ImpShopkeeper)
