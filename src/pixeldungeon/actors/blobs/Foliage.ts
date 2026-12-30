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
import { Journal } from '@/pixeldungeon/Journal'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Shadows } from '@/pixeldungeon/actors/buffs/Shadows'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { BlobEmitter } from '@/pixeldungeon/effects/BlobEmitter'
import { ShaftParticle } from '@/pixeldungeon/effects/particles/ShaftParticle'
import { bindLate, late } from '@/pixeldungeon/late'
import { Level } from '@/pixeldungeon/levels/Level'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { Blob } from './Blob'
import { text } from '@/pixeldungeon/content/Strings'

/**
 * The light of an underground garden. It never spreads or fades; burnt
 * ground under it grows back as grass, and a hero standing in it with no
 * enemy in sight melds into the shadows.
 */
export class Foliage extends Blob {
  protected override evolve(): void {
    const from = Blob.WIDTH + 1
    const to = Level.LENGTH - Blob.WIDTH - 1

    const map = Dungeon.level.map
    let regrowth = false

    let visible = false
    for (let pos = from; pos < to; pos++) {
      if (this.cur[pos] > 0) {
        this.off[pos] = this.cur[pos]
        this.volume += this.off[pos]

        if (map[pos] === Terrain.EMBERS) {
          map[pos] = Terrain.GRASS
          regrowth = true
        }

        visible = visible || Dungeon.visible[pos]
      } else {
        this.off[pos] = 0
      }
    }

    const hero = Dungeon.hero as Hero
    if (hero.isAlive() && hero.countVisibleEnemies() === 0 && this.cur[hero.pos] > 0) {
      Buff.affect(hero, Shadows)?.prolong()
    }

    if (regrowth) {
      late.GameScene.updateMap()
    }

    if (visible) {
      Journal.add('GARDEN')
    }
  }

  public override use(emitter: BlobEmitter): void {
    super.use(emitter)
    emitter.start(ShaftParticle.FACTORY, 0.9, 0)
  }

  public override tileDesc(): string {
    return text('actors.blobs.Foliage.tileDesc')
  }
}

registerClass('com.watabou.pixeldungeon.actors.blobs.Foliage', Foliage)
bindLate('Foliage', Foliage)
