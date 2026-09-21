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

import type { Char } from '@/pixeldungeon/actors/Char'
import { Blob } from '@/pixeldungeon/actors/blobs/Blob'
import { Fire } from '@/pixeldungeon/actors/blobs/Fire'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { FlameParticle } from '@/pixeldungeon/effects/particles/FlameParticle'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'

/** 0xff7708 */
export class FireTrap {
  private constructor() {}

  public static trigger(pos: number, _ch: Char | null): void {
    GameScene.addBlob(Blob.seed(pos, 2, Fire))
    CellEmitter.get(pos)?.burst(FlameParticle.FACTORY, 5)
  }
}
