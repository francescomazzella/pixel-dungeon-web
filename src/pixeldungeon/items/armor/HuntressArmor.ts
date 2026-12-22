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
import { toInt } from '@/java/lang'
import type { Callback } from '@/watabou/utils/misc'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { Mob } from '@/pixeldungeon/actors/mobs/Mob'
import { Shuriken } from '@/pixeldungeon/items/weapon/missiles/Shuriken'
import { Level } from '@/pixeldungeon/levels/Level'
import { bindLate } from '@/pixeldungeon/late'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { MissileSprite } from '@/pixeldungeon/sprites/MissileSprite'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { ClassArmor } from './ClassArmor'

const TXT_NO_ENEMIES = 'No enemies in sight'
const TXT_NOT_HUNTRESS = 'Only huntresses can use this armor!'

const AC_SPECIAL = 'SPECTRAL BLADES'

/**
 * The huntress's: a fan of spectral blades, one at every enemy in sight,
 * each striking as her held weapon would.
 */
export class HuntressArmor extends ClassArmor {
  private targets = new Map<Callback, Mob>()

  constructor() {
    super()

    this.name = 'huntress cloak'
    this.image = ItemSpriteSheet.ARMOR_HUNTRESS
  }

  public special(): string {
    return AC_SPECIAL
  }

  public doSpecial(): void {
    const user = HuntressArmor.curUser as Hero
    const proto = new Shuriken()

    // With no scene to fly through, a blade would land at once -- before the
    // rest are thrown and before her turn is paid for. Upstream's blades
    // always land after all that, so here their landings wait for it too.
    const landNow: Callback[] = []

    for (const mob of Dungeon.level.mobs) {
      if (!Level.fieldOfView[mob.pos]) {
        continue
      }

      const targets = this.targets
      const callback: Callback = {
        call(): void {
          user.attack(targets.get(callback) as Mob)
          targets.delete(callback)
          if (targets.size === 0) {
            user.spendAndNext(user.attackDelay())
          }
        },
      }

      const sprite = user.sprite?.parent?.recycle(MissileSprite) as MissileSprite | null | undefined
      if (sprite === null || sprite === undefined) {
        landNow.push(callback)
      } else {
        sprite.reset(user.pos, mob.pos, proto, callback)
      }
      this.targets.set(callback, mob)
    }

    if (this.targets.size === 0) {
      GLog.w(TXT_NO_ENEMIES)
      return
    }

    user.HP -= toInt(user.HP / 3)
    user.sprite?.zap(user.pos)
    user.busy()

    for (const callback of landNow) {
      callback.call()
    }
  }

  public override doEquip(hero: Hero): boolean {
    if (hero.heroClass === 'HUNTRESS') {
      return super.doEquip(hero)
    }
    GLog.w(TXT_NOT_HUNTRESS)
    return false
  }

  public override desc(): string {
    return (
      'A huntress in such cloak can create a fan of spectral blades. Each of these blades ' +
      "will target a single enemy in the huntress's field of view, inflicting damage depending " +
      'on her currently equipped melee weapon.'
    )
  }
}

registerClass('com.watabou.pixeldungeon.items.armor.HuntressArmor', HuntressArmor)
bindLate('HuntressArmor', HuntressArmor)
