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
import { Journal } from '@/pixeldungeon/Journal'
import { Hunger } from '@/pixeldungeon/actors/buffs/Hunger'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { BlobEmitter } from '@/pixeldungeon/effects/BlobEmitter'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { ShaftParticle } from '@/pixeldungeon/effects/particles/ShaftParticle'
import { DewVial } from '@/pixeldungeon/items/DewVial'
import type { Item } from '@/pixeldungeon/items/Item'
import { PotionOfHealing } from '@/pixeldungeon/items/potions/PotionOfHealing'
import { bindLate } from '@/pixeldungeon/late'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { WellWater } from './WellWater'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_PROCCED = (): string => text('actors.blobs.WaterOfHealth.TXT_PROCCED')

/** Heals, uncurses what is worn and sates hunger; or fills a dew vial thrown in. */
export class WaterOfHealth extends WellWater {
  protected override affectHero(hero: Hero): boolean {
    Sample.INSTANCE.play(Assets.SND_DRINK)

    PotionOfHealing.heal(hero)
    hero.belongings.uncurseEquipped()
    ;(hero.buff(Hunger) as Hunger).satisfy(Hunger.STARVING)

    CellEmitter.get(this.pos)?.start(ShaftParticle.FACTORY, 0.2, 3)
    hero.interrupt()

    GLog.p(TXT_PROCCED())

    Journal.remove('WELL_OF_HEALTH')

    return true
  }

  protected override affectItem(item: Item): Item | null {
    if (item instanceof DewVial && !item.isFull()) {
      item.fill()
      Journal.remove('WELL_OF_HEALTH')
      return item
    }

    return null
  }

  public override use(emitter: BlobEmitter): void {
    super.use(emitter)
    emitter.start(Speck.factory(Speck.HEALING), 0.5, 0)
  }

  public override tileDesc(): string {
    return (
      'Power of health radiates from the water of this well. ' +
      'Take a sip from it to heal your wounds and satisfy hunger.'
    )
  }
}

registerClass('com.watabou.pixeldungeon.actors.blobs.WaterOfHealth', WaterOfHealth)
bindLate('WaterOfHealth', WaterOfHealth)
