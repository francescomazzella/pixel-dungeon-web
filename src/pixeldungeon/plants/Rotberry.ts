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
import type { Char } from '@/pixeldungeon/actors/Char'
import { Blob } from '@/pixeldungeon/actors/blobs/Blob'
import { ToxicGas } from '@/pixeldungeon/actors/blobs/ToxicGas'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Roots } from '@/pixeldungeon/actors/buffs/Roots'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { Speck } from '@/pixeldungeon/effects/Speck'
import type { Bag } from '@/pixeldungeon/items/bags/Bag'
import { PotionOfStrength } from '@/pixeldungeon/items/potions/PotionOfStrength'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Plant, Seed as PlantSeed } from './Plant'

const TXT_DESC = 'Berries of this shrub taste like sweet, sweet death.'

export class Rotberry extends Plant {
  constructor() {
    super()
    this.image = 7
    this.plantName = 'Rotberry'
  }

  public override activate(ch: Char | null): void {
    super.activate(ch)

    GameScene.addBlob(Blob.seed(this.pos, 100, ToxicGas))

    Dungeon.level.drop(new Seed(), this.pos).sprite?.drop()

    if (ch !== null) {
      Buff.prolong(ch, Roots, Roots.TICK * 3)
    }
  }

  public override desc(): string {
    return TXT_DESC
  }
}

export class Seed extends PlantSeed {
  constructor() {
    super()
    this.plantName = 'Rotberry'

    this.name = 'seed of ' + this.plantName
    this.image = ItemSpriteSheet.SEED_ROTBERRY

    this.plantClass = Rotberry
    this.alchemyClass = PotionOfStrength
  }

  /** Picking it up wakes the whole floor. */
  public override collect(container: Bag): boolean {
    if (super.collect(container)) {
      if (Dungeon.level !== null && Dungeon.hero !== null) {
        for (const mob of Dungeon.level.mobs) {
          mob.beckon(Dungeon.hero.pos)
        }

        GLog.w('The seed emits a roar that echoes throughout the dungeon!')
        CellEmitter.center(Dungeon.hero.pos)?.start(Speck.factory(Speck.SCREAM), 0.3, 3)
        Sample.INSTANCE.play(Assets.SND_CHALLENGE)
      }

      return true
    } else {
      return false
    }
  }

  public override desc(): string {
    return TXT_DESC
  }
}

registerClass('com.watabou.pixeldungeon.plants.Rotberry', Rotberry)
registerClass('com.watabou.pixeldungeon.plants.Rotberry$Seed', Seed)
