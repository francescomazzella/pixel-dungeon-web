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

import { skipped } from '@/java/notPorted'
import { registerClass } from '@/java/registry'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { ResultDescriptions } from '@/pixeldungeon/ResultDescriptions'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Blob } from '@/pixeldungeon/actors/blobs/Blob'
import { Fire } from '@/pixeldungeon/actors/blobs/Fire'
import type { Doom } from '@/pixeldungeon/actors/hero/Hero'
import { Level } from '@/pixeldungeon/levels/Level'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Buff } from './Buff'

/** On fire: damage every turn, and it sets the floor alight under you. */
export class Burning extends Buff implements Doom {
  private static readonly TXT_BURNED_TO_DEATH = 'You burned to death...'

  private static readonly DURATION = 8

  private left = 0

  private static readonly LEFT = 'left'

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(Burning.LEFT, this.left)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    this.left = bundle.getFloat(Burning.LEFT)
  }

  protected override act(): boolean {
    const target = this.target

    if (target.isAlive()) {
      // Upstream lights the hero up while burning, and burns a scroll or cooks
      // mystery meat out of the pack; a thief loses the scroll it stole.
      skipped('Burning.act (Light, Scroll, MysteryMeat, Thief)')

      target.damage(Random.IntBetween(1, 5), this)
    } else {
      this.detach()
    }

    if (Level.flamable[target.pos]) {
      GameScene.addBlob(Blob.seed(target.pos, 4, Fire))
    }

    this.spend(Actor.TICK)
    this.left -= Actor.TICK

    if (
      this.left <= 0 ||
      Random.Float() > (2 + target.HP / target.HT) / 3 ||
      (Level.water[target.pos] && !target.flying)
    ) {
      this.detach()
    }

    return true
  }

  public reignite(ch: Char): void {
    this.left = Burning.duration(ch)
  }

  public override icon(): number {
    return BuffIndicator.FIRE
  }

  public override toString(): string {
    return 'Burning'
  }

  public static duration(ch: Char): number {
    // Upstream shortens this by RingOfElements.Resistance.
    skipped('Burning.duration (needs RingOfElements)')
    return Burning.DURATION
  }

  public onDeath(): void {
    skipped('Burning.onDeath Badges.validateDeathFromFire')

    Dungeon.fail(Utils.format(ResultDescriptions.BURNING, Dungeon.depth))
    GLog.n(Burning.TXT_BURNED_TO_DEATH)
  }
}

registerClass('com.watabou.pixeldungeon.actors.buffs.Burning', Burning)
