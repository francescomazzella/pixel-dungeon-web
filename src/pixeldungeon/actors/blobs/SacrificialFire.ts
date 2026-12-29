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
import type { Bundle } from '@/watabou/utils/Bundle'
import { Random } from '@/watabou/utils/Random'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { DungeonTilemap } from '@/pixeldungeon/DungeonTilemap'
import { Journal } from '@/pixeldungeon/Journal'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { FlavourBuff } from '@/pixeldungeon/actors/buffs/FlavourBuff'
import type { BlobEmitter } from '@/pixeldungeon/effects/BlobEmitter'
import { Flare } from '@/pixeldungeon/effects/Flare'
import { Wound } from '@/pixeldungeon/effects/Wound'
import { SacrificialParticle } from '@/pixeldungeon/effects/particles/SacrificialParticle'
import { bindLate, late } from '@/pixeldungeon/late'
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Blob } from './Blob'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_WORTHY = (): string => text('actors.blobs.SacrificialFire.TXT_WORTHY')
const TXT_UNWORTHY = (): string => text('actors.blobs.SacrificialFire.TXT_UNWORTHY')
const TXT_REWARD = (): string => text('actors.blobs.SacrificialFire.TXT_REWARD')

/**
 * The altar's fire. Whatever stands in it is marked; a marked creature that
 * dies feeds the fire with its experience, and once the fire has had its fill
 * it leaves a scroll of wipe out on the altar.
 *
 * Mob, Hero, the scroll and GameScene come through `late`: a blob sits beneath
 * all of them in the import graph.
 */
export class SacrificialFire extends Blob {
  protected pos = 0

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)

    for (let i = 0; i < Blob.LENGTH; i++) {
      if (this.cur[i] > 0) {
        this.pos = i
        break
      }
    }
  }

  protected override evolve(): void {
    this.volume = this.off[this.pos] = this.cur[this.pos]
    const ch = Actor.findChar(this.pos)
    if (ch !== null) {
      if (Dungeon.visible[this.pos] && ch.buff(Marked) === null) {
        ch.sprite?.emitter()?.burst(SacrificialParticle.FACTORY, 20)
        Sample.INSTANCE.play(Assets.SND_BURNING)
      }
      Buff.prolong(ch, Marked, Marked.DURATION)
    }
    if (Dungeon.visible[this.pos]) {
      Journal.add('SACRIFICIAL_FIRE')
    }
  }

  /** Upstream's `seed`: the fire is one cell, so seeding moves it. */
  public override seed(cell: number, amount: number): void {
    this.cur[this.pos] = 0
    this.pos = cell
    this.volume = this.cur[this.pos] = amount
  }

  public override use(emitter: BlobEmitter): void {
    super.use(emitter)
    emitter.pour(SacrificialParticle.FACTORY, 0.04)
  }

  public static sacrifice(ch: Char): void {
    Wound.hitChar(ch)

    const fire = Dungeon.level.blobs.get(SacrificialFire) as SacrificialFire | undefined
    if (fire !== undefined) {
      let exp = 0
      if (ch instanceof late.Mob) {
        exp = ch.exp() * Random.IntRange(1, 3)
      } else if (ch instanceof late.Hero) {
        exp = ch.maxExp()
      }

      if (exp > 0) {
        const volume = fire.volume - exp
        if (volume > 0) {
          fire.seed(fire.pos, volume)
          GLog.w(TXT_WORTHY())
        } else {
          fire.seed(fire.pos, 0)
          Journal.remove('SACRIFICIAL_FIRE')

          GLog.w(TXT_REWARD())
          const parent = ch.sprite?.parent
          if (parent !== null && parent !== undefined) {
            late.GameScene.effect(
              new Flare(7, 32)
                .flareColor(0x66ffff, true)
                .showAt(parent, DungeonTilemap.tileCenterToWorld(fire.pos), 2),
            )
          }
          Dungeon.level.drop(new late.ScrollOfWipeOut(), fire.pos).sprite?.drop()
        }
      } else {
        GLog.w(TXT_UNWORTHY())
      }
    }
  }

  public override tileDesc(): string {
    return 'Sacrificial fire burns here. Every creature touched by this fire is marked as an offering for the spirits of the dungeon.'
  }
}

/** Upstream `SacrificialFire.Marked`: dying while it lasts is the sacrifice. */
export class Marked extends FlavourBuff {
  public static readonly DURATION = 5

  public override icon(): number {
    return BuffIndicator.SACRIFICE
  }

  public override toString(): string {
    return 'Marked for sacrifice'
  }

  public override detach(): void {
    if (!this.target.isAlive()) {
      SacrificialFire.sacrifice(this.target)
    }
    super.detach()
  }
}

registerClass('com.watabou.pixeldungeon.actors.blobs.SacrificialFire', SacrificialFire)
registerClass('com.watabou.pixeldungeon.actors.blobs.SacrificialFire$Marked', Marked)
bindLate('SacrificialFire', SacrificialFire)
