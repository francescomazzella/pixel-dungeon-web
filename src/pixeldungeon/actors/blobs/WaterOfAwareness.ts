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
import { Badges } from '@/pixeldungeon/Badges'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { DungeonTilemap } from '@/pixeldungeon/DungeonTilemap'
import { Journal } from '@/pixeldungeon/Journal'
import { Awareness } from '@/pixeldungeon/actors/buffs/Awareness'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { BlobEmitter } from '@/pixeldungeon/effects/BlobEmitter'
import { Identification } from '@/pixeldungeon/effects/Identification'
import { Speck } from '@/pixeldungeon/effects/Speck'
import type { Item } from '@/pixeldungeon/items/Item'
import { bindLate, late } from '@/pixeldungeon/late'
import { Level } from '@/pixeldungeon/levels/Level'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { WellWater } from './WellWater'

const TXT_PROCCED =
  'As you take a sip, you feel the knowledge pours into your mind. ' +
  'Now you know everything about your equipped items. Also you sense ' +
  'all items on the level and know all its secrets.'

/** Identifies what is worn, reveals the floor's secrets; or identifies an item thrown in. */
export class WaterOfAwareness extends WellWater {
  protected override affectHero(hero: Hero): boolean {
    Sample.INSTANCE.play(Assets.SND_DRINK)
    this.emitter?.parent?.add(new Identification(DungeonTilemap.tileCenterToWorld(this.pos)))

    hero.belongings.observe()

    for (let i = 0; i < Level.LENGTH; i++) {
      const terr = Dungeon.level.map[i]
      if ((Terrain.flags[terr] & Terrain.SECRET) !== 0) {
        Level.set(i, Terrain.discover(terr))
        late.GameScene.updateMapCell(i)

        if (Dungeon.visible[i]) {
          late.GameScene.discoverTile(i, terr)
        }
      }
    }

    Buff.affectFor(hero, Awareness, Awareness.DURATION)
    Dungeon.observe()
    hero.interrupt()

    GLog.p(TXT_PROCCED)

    Journal.remove('WELL_OF_AWARENESS')

    return true
  }

  protected override affectItem(item: Item): Item | null {
    if (item.isIdentified()) {
      return null
    } else {
      item.identify()
      Badges.validateItemLevelAquired(item)

      this.emitter?.parent?.add(new Identification(DungeonTilemap.tileCenterToWorld(this.pos)))

      Journal.remove('WELL_OF_AWARENESS')

      return item
    }
  }

  public override use(emitter: BlobEmitter): void {
    super.use(emitter)
    emitter.pour(Speck.factory(Speck.QUESTION), 0.3)
  }

  public override tileDesc(): string {
    return (
      'Power of knowledge radiates from the water of this well. ' +
      'Take a sip from it to reveal all secrets of equipped items.'
    )
  }
}

registerClass('com.watabou.pixeldungeon.actors.blobs.WaterOfAwareness', WaterOfAwareness)
bindLate('WaterOfAwareness', WaterOfAwareness)
