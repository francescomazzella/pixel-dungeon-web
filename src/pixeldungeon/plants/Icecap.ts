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
import { INT_MAX } from '@/java/lang'
import { PathFinder } from '@/watabou/utils/PathFinder'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Fire } from '@/pixeldungeon/actors/blobs/Fire'
import { Freezing } from '@/pixeldungeon/actors/blobs/Freezing'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { PotionOfFrost } from '@/pixeldungeon/items/potions/PotionOfFrost'
import { Level } from '@/pixeldungeon/levels/Level'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { BArray } from '@/pixeldungeon/utils/BArray'
import { Plant, Seed as PlantSeed } from './Plant'

const TXT_DESC = 'Upon touching an Icecap excretes a pollen, which freezes everything in its vicinity.'

export class Icecap extends Plant {
  constructor() {
    super()
    this.image = 1
    this.plantName = 'Icecap'
  }

  public override activate(ch: Char | null): void {
    super.activate(ch)

    PathFinder.buildDistanceMap(this.pos, BArray.not(Level.losBlocking, null), 1)

    const fire = (Dungeon.level.blobs.get(Fire) ?? null) as Fire | null

    for (let i = 0; i < Level.LENGTH; i++) {
      if (PathFinder.distance[i] < INT_MAX) {
        Freezing.affect(i, fire)
      }
    }
  }

  public override desc(): string {
    return TXT_DESC
  }
}

export class Seed extends PlantSeed {
  constructor() {
    super()
    this.plantName = 'Icecap'

    this.name = 'seed of ' + this.plantName
    this.image = ItemSpriteSheet.SEED_ICECAP

    this.plantClass = Icecap
    this.alchemyClass = PotionOfFrost
  }

  public override desc(): string {
    return TXT_DESC
  }
}

registerClass('com.watabou.pixeldungeon.plants.Icecap', Icecap)
registerClass('com.watabou.pixeldungeon.plants.Icecap$Seed', Seed)
