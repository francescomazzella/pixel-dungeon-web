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
import { ToxicGas } from '@/pixeldungeon/actors/blobs/ToxicGas'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { Potion } from './Potion'

export class PotionOfToxicGas extends Potion {
  constructor() {
    super()
    this.name = 'Potion of Toxic Gas'
  }

  public override shatter(cell: number): void {
    if (Dungeon.visible[cell]) {
      this.setKnown()

      this.splash(cell)
      Sample.INSTANCE.play(Assets.SND_SHATTER)
    }

    GameScene.addBlob(Blob.seed(cell, 1000, ToxicGas))
  }

  protected override isHarmful(): boolean {
    return true
  }

  public override desc(): string {
    return (
      'Uncorking or shattering this pressurized glass will cause ' +
      'its contents to explode into a deadly cloud of toxic green gas. ' +
      'You might choose to fling this potion at distant enemies ' +
      'instead of uncorking it by hand.'
    )
  }

  public override price(): number {
    return this.isKnown() ? 40 * this.getQuantity() : super.price()
  }
}

registerClass('com.watabou.pixeldungeon.items.potions.PotionOfToxicGas', PotionOfToxicGas)
