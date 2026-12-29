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
import type { Char } from '@/pixeldungeon/actors/Char'
import { Blob } from '@/pixeldungeon/actors/blobs/Blob'
import { ConfusionGas } from '@/pixeldungeon/actors/blobs/ConfusionGas'
import { PotionOfInvisibility } from '@/pixeldungeon/items/potions/PotionOfInvisibility'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { Plant, Seed as PlantSeed } from './Plant'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_DESC = (): string => text('plants.Dreamweed.TXT_DESC')

export class Dreamweed extends Plant {
  constructor() {
    super()
    this.image = 3
    this.plantName = 'Dreamweed'
  }

  public override activate(ch: Char | null): void {
    super.activate(ch)

    if (ch !== null) {
      GameScene.addBlob(Blob.seed(this.pos, 400, ConfusionGas))
    }
  }

  public override desc(): string {
    return TXT_DESC()
  }
}

export class Seed extends PlantSeed {
  constructor() {
    super()
    this.useDef('plants.Dreamweed.Seed')
    this.plantName = 'Dreamweed'

    this.name = 'seed of ' + this.plantName

    this.plantClass = Dreamweed
    this.alchemyClass = PotionOfInvisibility
  }

  public override desc(): string {
    return TXT_DESC()
  }
}

registerClass('com.watabou.pixeldungeon.plants.Dreamweed', Dreamweed)
registerClass('com.watabou.pixeldungeon.plants.Dreamweed$Seed', Seed)
