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

import { ElmoParticle } from '@/pixeldungeon/effects/particles/ElmoParticle'
import { Light } from './Light'
import { Badges } from '@/pixeldungeon/Badges'
import { bindLate, optionalLate, late } from '@/pixeldungeon/late'
import { registerClass } from '@/java/registry'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { ResultDescriptions } from '@/pixeldungeon/ResultDescriptions'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Blob } from '@/pixeldungeon/actors/blobs/Blob'
import { Fire } from '@/pixeldungeon/actors/blobs/Fire'
import type { Doom, Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Heap } from '@/pixeldungeon/items/Heap'
import { Scroll } from '@/pixeldungeon/items/scrolls/Scroll'
import { ChargrilledMeat } from '@/pixeldungeon/items/food/ChargrilledMeat'
import { MysteryMeat } from '@/pixeldungeon/items/food/MysteryMeat'
import { Level } from '@/pixeldungeon/levels/Level'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Buff } from './Buff'
import { text } from '@/pixeldungeon/content/Strings'

/** On fire: damage every turn, and it sets the floor alight under you. */
export class Burning extends Buff implements Doom {
  private static get TXT_BURNS_UP(): string {
    return text('actors.buffs.Burning.TXT_BURNS_UP')
  }

  private static get TXT_BURNED_TO_DEATH(): string {
    return text('actors.buffs.Burning.TXT_BURNED_TO_DEATH')
  }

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
      const hero = target === (Dungeon.hero as Char | null) ? (target as Hero) : null

      if (hero !== null) {
        // Burning is its own light source, renewed each turn it lasts.
        Buff.prolong(hero, Light, Actor.TICK * 1.01)
      }

      target.damage(Random.IntBetween(1, 5), this)

      if (hero !== null) {
        let item = hero.belongings.randomUnequipped()
        if (item instanceof Scroll) {
          item = item.detach(hero.belongings.backpack)
          GLog.w(Burning.TXT_BURNS_UP, String(item))

          Heap.burnFX(target.pos)
        } else if (item instanceof MysteryMeat) {
          item = item.detach(hero.belongings.backpack)
          const steak = new ChargrilledMeat()
          if (!steak.collect(hero.belongings.backpack)) {
            Dungeon.level.drop(steak, target.pos).sprite?.drop()
          }
          GLog.w(Burning.TXT_BURNS_UP, String(item))

          Heap.burnFX(target.pos)
        }
      } else if (target instanceof late.Thief && target.item instanceof late.Scroll) {
        // A thief carrying off a scroll loses it to the flames.
        target.item = null
        target.sprite?.emitter()?.burst(ElmoParticle.FACTORY, 6)
      }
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
    return text('actors.buffs.Burning.toString')
  }

  public static duration(ch: Char): number {
    // A ring of elements shortens it. The rings sit above the buffs in the
    // import graph, so the class is reached through `late`; with no rings
    // loaded there is simply nothing to find.
    const Resistance = optionalLate('Resistance')
    const r = Resistance === null ? null : ch.buff(Resistance)
    return r !== null ? r.durationFactor() * Burning.DURATION : Burning.DURATION
  }

  public onDeath(): void {
    Badges.validateDeathFromFire()

    Dungeon.fail(Utils.format(ResultDescriptions.BURNING, Dungeon.depth))
    GLog.n(Burning.TXT_BURNED_TO_DEATH)
  }
}

registerClass('com.watabou.pixeldungeon.actors.buffs.Burning', Burning)

bindLate('Burning', Burning)
