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
import { bindLate } from '@/pixeldungeon/late'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Random } from '@/watabou/utils/Random'
import type { Callback } from '@/watabou/utils/misc'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { ResultDescriptions } from '@/pixeldungeon/ResultDescriptions'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Blob } from '@/pixeldungeon/actors/blobs/Blob'
import { Fire } from '@/pixeldungeon/actors/blobs/Fire'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Burning } from '@/pixeldungeon/actors/buffs/Burning'
import { MagicMissile } from '@/pixeldungeon/effects/MagicMissile'
import { FlameParticle } from '@/pixeldungeon/effects/particles/FlameParticle'
import { Item } from '@/pixeldungeon/items/Item'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Level } from '@/pixeldungeon/levels/Level'
import { Ballistica } from '@/pixeldungeon/mechanics/Ballistica'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Wand } from './Wand'

/** Sets fire to what it hits, and to everything flammable on the way. */
export class WandOfFirebolt extends Wand {
  constructor() {
    super()

    this.name = 'Wand of Firebolt'
  }

  protected override onZap(cell: number): void {
    const level = this.power()

    for (let i = 1; i < Ballistica.distance - 1; i++) {
      const c = Ballistica.trace[i]
      if (Level.flamable[c]) {
        GameScene.addBlob(Blob.seed(c, 1, Fire))
      }
    }

    GameScene.addBlob(Blob.seed(cell, 1, Fire))

    const ch = Actor.findChar(cell)
    if (ch !== null) {
      ch.damage(Random.IntBetween(1, 8 + level * level), this)
      Buff.affect(ch, Burning)?.reignite(ch)

      ch.sprite?.emitter()?.burst(FlameParticle.FACTORY, 5)

      if (ch === (Item.curUser as Hero | null as unknown) && !ch.isAlive()) {
        Dungeon.fail(Utils.format(ResultDescriptions.WAND, this.name, Dungeon.depth))
        GLog.n('You killed yourself with your own Wand of Firebolt...')
      }
    }
  }

  protected override fx(cell: number, callback: Callback): void {
    const user = Item.curUser as Hero
    MagicMissile.fire(user.sprite!.parent!, user.pos, cell, callback)
    Sample.INSTANCE.play(Assets.SND_ZAP)
  }

  public override desc(): string {
    return (
      'This wand unleashes bursts of magical fire. It will ignite ' +
      'flammable terrain, and will damage and burn a creature it hits.'
    )
  }
}

registerClass('com.watabou.pixeldungeon.items.wands.WandOfFirebolt', WandOfFirebolt)

bindLate('WandOfFirebolt', WandOfFirebolt)
