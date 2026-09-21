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

import { INT_MAX } from '@/java/lang'
import { registerClass } from '@/java/registry'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Fire } from '@/pixeldungeon/actors/blobs/Fire'
import { Freezing } from '@/pixeldungeon/actors/blobs/Freezing'
import { Level } from '@/pixeldungeon/levels/Level'
import { BArray } from '@/pixeldungeon/utils/BArray'
import { Potion } from './Potion'

export class PotionOfFrost extends Potion {
  private static readonly DISTANCE = 2

  constructor() {
    super()
    this.name = 'Potion of Frost'
  }

  public override shatter(cell: number): void {
    PathFinder.buildDistanceMap(cell, BArray.not(Level.losBlocking, null), PotionOfFrost.DISTANCE)

    const fire = (Dungeon.level.blobs.get(Fire) ?? null) as Fire | null

    let visible = false
    for (let i = 0; i < Level.LENGTH; i++) {
      if (PathFinder.distance[i] < INT_MAX) {
        visible = Freezing.affect(i, fire) || visible
      }
    }

    if (visible) {
      this.splash(cell)
      Sample.INSTANCE.play(Assets.SND_SHATTER)

      this.setKnown()
    }
  }

  public override desc(): string {
    return (
      'Upon exposure to open air, this chemical will evaporate into a freezing cloud, causing ' +
      'any creature that contacts it to be frozen in place, unable to act and move.'
    )
  }

  public override price(): number {
    return this.isKnown() ? 50 * this.getQuantity() : super.price()
  }
}

registerClass('com.watabou.pixeldungeon.items.potions.PotionOfFrost', PotionOfFrost)
