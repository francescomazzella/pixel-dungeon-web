/*
 * Pixel Dungeon
 * Copyright (C) 2012-2015 Oleg Dolya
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
import { skipped } from '@/java/notPorted'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { Level } from '../Level'
import { Terrain } from '../Terrain'

/**
 * Walking through tall grass flattens it — which opens a line of sight — and
 * can shake loose a seed or a dewdrop.
 *
 * PARTIAL PORT — vertical slice. The terrain change and the vision update are
 * ported; the drops, the Warden's barkskin and the leaf burst are not.
 */
export class HighGrass {
  private constructor() {}

  public static trample(level: Level, pos: number, ch: Char | null): void {
    Level.set(pos, Terrain.GRASS)
    GameScene.updateMapCell(pos)

    skipped('HighGrass.trample seed/dew drops, barkskin, leaf particles')

    Dungeon.observe()
  }
}
