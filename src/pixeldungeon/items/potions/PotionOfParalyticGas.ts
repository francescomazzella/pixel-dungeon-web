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
import { Blob } from '@/pixeldungeon/actors/blobs/Blob'
import { ParalyticGas } from '@/pixeldungeon/actors/blobs/ParalyticGas'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { Potion } from './Potion'

export class PotionOfParalyticGas extends Potion {
  constructor() {
    super()
    this.name = 'Potion of Paralytic Gas'
  }

  public override shatter(cell: number): void {
    if (Dungeon.visible[cell]) {
      this.setKnown()

      this.splash(cell)
      Sample.INSTANCE.play(Assets.SND_SHATTER)
    }

    GameScene.addBlob(Blob.seed(cell, 1000, ParalyticGas))
  }

  protected override isHarmful(): boolean {
    return true
  }

  public override desc(): string {
    return (
      'Upon exposure to open air, the liquid in this flask will vaporize ' +
      'into a numbing yellow haze. Anyone who inhales the cloud will be paralyzed ' +
      'instantly, unable to move for some time after the cloud dissipates. This ' +
      'item can be thrown at distant enemies to catch them within the effect of the gas.'
    )
  }

  public override price(): number {
    return this.isKnown() ? 40 * this.getQuantity() : super.price()
  }
}

registerClass('com.watabou.pixeldungeon.items.potions.PotionOfParalyticGas', PotionOfParalyticGas)
