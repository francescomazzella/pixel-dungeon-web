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
import type { Bundle } from '@/watabou/utils/Bundle'
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { bindLate } from '@/pixeldungeon/late'
import { FlavourBuff } from './FlavourBuff'
import { text } from '@/pixeldungeon/content/Strings'

const OBJECT = 'object'

/**
 * The sniper's mark on the last thing he hit at range: a throw at it comes
 * twice as fast, while the mark lasts.
 */
export class SnipersMark extends FlavourBuff {
  /** The marked actor's id. */
  public object = 0

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(OBJECT, this.object)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    this.object = bundle.getInt(OBJECT)
  }

  public override icon(): number {
    return BuffIndicator.MARK
  }

  public override toString(): string {
    return text('actors.buffs.SnipersMark.toString')
  }
}

registerClass('com.watabou.pixeldungeon.actors.buffs.SnipersMark', SnipersMark)
bindLate('SnipersMark', SnipersMark)
