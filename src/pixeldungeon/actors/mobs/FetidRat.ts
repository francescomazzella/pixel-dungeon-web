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
import { Blob } from '@/pixeldungeon/actors/blobs/Blob'
import { ParalyticGas } from '@/pixeldungeon/actors/blobs/ParalyticGas'
import { RatSkull } from '@/pixeldungeon/items/quest/RatSkull'
import { bindLate } from '@/pixeldungeon/late'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import type { Char } from '../Char'
import { Mob } from './Mob'
import { text } from '@/pixeldungeon/content/Strings'

/**
 * The sad ghost's killer. Hitting it vents paralytic gas, and it leaves its
 * skull behind as proof.
 */
export class FetidRat extends Mob {
  constructor() {
    super()
    this.useDef('FetidRat')
  }

  public override defenseVerb(): string {
    return text('actors.mobs.FetidRat.defenseVerb')
  }

  public override defenseProc(enemy: Char, damage: number): number {
    GameScene.addBlob(Blob.seed(this.pos, 20, ParalyticGas))
    return super.defenseProc(enemy, damage)
  }

  public override die(cause: unknown): void {
    super.die(cause)
    Dungeon.level.drop(new RatSkull(), this.pos).sprite?.drop()
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.FetidRat', FetidRat)
bindLate('FetidRat', FetidRat)
