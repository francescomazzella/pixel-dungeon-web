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

import { bindLate } from '@/pixeldungeon/late'
import type { Emitter } from '@/watabou/noosa/particles/Emitter'
import { DungeonTilemap } from '@/pixeldungeon/DungeonTilemap'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'

/**
 * Borrows a pooled emitter from the scene and parks it over one cell.
 *
 * Upstream returns a plain Emitter and would throw if there were no scene; here
 * the missing scene is in the type, so callers use `?.`.
 */
export class CellEmitter {
  private constructor() {}

  public static get(cell: number): Emitter | null {
    const p = DungeonTilemap.tileToWorld(cell)

    const emitter = GameScene.emitter()
    emitter?.pos(p.x, p.y, DungeonTilemap.SIZE, DungeonTilemap.SIZE)

    return emitter
  }

  public static center(cell: number): Emitter | null {
    const p = DungeonTilemap.tileToWorld(cell)

    const emitter = GameScene.emitter()
    emitter?.pos(p.x + DungeonTilemap.SIZE / 2, p.y + DungeonTilemap.SIZE / 2)

    return emitter
  }

  public static bottom(cell: number): Emitter | null {
    const p = DungeonTilemap.tileToWorld(cell)

    const emitter = GameScene.emitter()
    emitter?.pos(p.x, p.y + DungeonTilemap.SIZE, DungeonTilemap.SIZE, 0)

    return emitter
  }
}

// ItemSprite reaches CellEmitter through `late`; see late.ts.
bindLate('CellEmitter', CellEmitter)
