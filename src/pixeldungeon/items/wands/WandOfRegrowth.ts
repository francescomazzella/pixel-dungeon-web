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
import type { Callback } from '@/watabou/utils/misc'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Blob } from '@/pixeldungeon/actors/blobs/Blob'
import { Regrowth } from '@/pixeldungeon/actors/blobs/Regrowth'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { MagicMissile } from '@/pixeldungeon/effects/MagicMissile'
import { Item } from '@/pixeldungeon/items/Item'
import { Level } from '@/pixeldungeon/levels/Level'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { Ballistica } from '@/pixeldungeon/mechanics/Ballistica'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Wand } from './Wand'

/** Grass along the bolt's path, and where it lands a burst of growth that roots all in it. */
export class WandOfRegrowth extends Wand {
  constructor() {
    super()

    this.name = 'Wand of Regrowth'
  }

  protected override onZap(cell: number): void {
    for (let i = 1; i < Ballistica.distance - 1; i++) {
      const p = Ballistica.trace[i]
      const c = Dungeon.level.map[p]
      if (c === Terrain.EMPTY || c === Terrain.EMBERS || c === Terrain.EMPTY_DECO) {
        Level.set(p, Terrain.GRASS)
        GameScene.updateMapCell(p)
        if (Dungeon.visible[p]) {
          GameScene.discoverTile(p, c)
        }
      }
    }

    const c = Dungeon.level.map[cell]
    if (
      c === Terrain.EMPTY ||
      c === Terrain.EMBERS ||
      c === Terrain.EMPTY_DECO ||
      c === Terrain.GRASS ||
      c === Terrain.HIGH_GRASS
    ) {
      GameScene.addBlob(Blob.seed(cell, (this.power() + 2) * 20, Regrowth))
    } else {
      GLog.i('nothing happened')
    }
  }

  protected override fx(cell: number, callback: Callback): void {
    const user = Item.curUser as Hero
    MagicMissile.foliage(user.sprite!.parent!, user.pos, cell, callback)
    Sample.INSTANCE.play(Assets.SND_ZAP)
  }

  public override desc(): string {
    return '"When life ceases new life always begins to grow... The eternal cycle always remains!"'
  }
}

registerClass('com.watabou.pixeldungeon.items.wands.WandOfRegrowth', WandOfRegrowth)
