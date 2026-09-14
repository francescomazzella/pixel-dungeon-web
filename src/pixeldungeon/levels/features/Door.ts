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
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { Level } from '../Level'
import { Terrain } from '../Terrain'

/** Doors open as a creature steps in and close behind it. */
export class Door {
  private constructor() {}

  public static enter(pos: number): void {
    Level.set(pos, Terrain.OPEN_DOOR)
    GameScene.updateMapCell(pos)
    Dungeon.observe()

    if (Dungeon.visible[pos]) {
      Sample.INSTANCE.play(Assets.SND_OPEN)
    }
  }

  public static leave(pos: number): void {
    // Upstream keeps the door open while an item lies in it; heaps are not
    // ported yet, so the doorway is always empty.
    Level.set(pos, Terrain.DOOR)
    GameScene.updateMapCell(pos)
    Dungeon.observe()
  }
}
