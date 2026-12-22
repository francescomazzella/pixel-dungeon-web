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
import { Camera } from '@/watabou/noosa/Camera'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Fury } from '@/pixeldungeon/actors/buffs/Fury'
import { Invisibility } from '@/pixeldungeon/actors/buffs/Invisibility'
import { Paralysis } from '@/pixeldungeon/actors/buffs/Paralysis'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { Level } from '@/pixeldungeon/levels/Level'
import { Ballistica } from '@/pixeldungeon/mechanics/Ballistica'
import { bindLate } from '@/pixeldungeon/late'
import type { CellSelectorListener } from '@/pixeldungeon/scenes/CellSelector'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { ClassArmor } from './ClassArmor'

const LEAP_TIME = 1
const SHOCK_TIME = 3

const AC_SPECIAL = 'HEROIC LEAP'

const TXT_NOT_WARRIOR = 'Only warriors can use this armor!'

/** The warrior's: a heroic leap that stuns everything round where he lands. */
export class WarriorArmor extends ClassArmor {
  constructor() {
    super()

    this.name = 'warrior suit of armor'
    this.image = ItemSpriteSheet.ARMOR_WARRIOR
  }

  public special(): string {
    return AC_SPECIAL
  }

  public doSpecial(): void {
    GameScene.selectCell(leaper)
  }

  public override doEquip(hero: Hero): boolean {
    if (hero.heroClass === 'WARRIOR') {
      return super.doEquip(hero)
    }
    GLog.w(TXT_NOT_WARRIOR)
    return false
  }

  public override desc(): string {
    return (
      'While this armor looks heavy, it allows a warrior to perform heroic leap towards ' +
      'a targeted location, slamming down to stun all neighbouring enemies.'
    )
  }

  /** Upstream's `curUser`, read by the module-level leaper. */
  public static user(): Hero {
    return WarriorArmor.curUser as Hero
  }
}

const leaper: CellSelectorListener = {
  onSelect(target: number | null): void {
    const user = WarriorArmor.user()
    if (target === null || target === user.pos) {
      return
    }

    // He lands short of anyone in the way.
    let cell = Ballistica.cast(user.pos, target, false, true)
    if (Actor.findChar(cell) !== null && cell !== user.pos) {
      cell = Ballistica.trace[Ballistica.distance - 2] as number
    }

    user.HP -= toInt(user.HP / 3)
    if (user.subClass === 'BERSERKER' && user.HP <= user.HT * Fury.LEVEL) {
      Buff.affect(user, Fury)
    }

    Invisibility.dispel()

    const dest = cell
    user.busy()

    const land = (): void => {
      user.move(dest)
      Dungeon.level.press(dest, user)
      Dungeon.observe()

      for (const n of Level.NEIGHBOURS8) {
        const mob = Actor.findChar(user.pos + n)
        if (mob !== null && mob !== user) {
          Buff.prolong(mob, Paralysis, SHOCK_TIME)
        }
      }

      CellEmitter.center(dest)?.burst(Speck.factory(Speck.DUST), 10)
      Camera.main?.shake(2, 0.5)
      user.spendAndNext(LEAP_TIME)
    }

    // With no sprite to jump, he lands at once.
    if (user.sprite === null) {
      land()
    } else {
      user.sprite.jump(user.pos, cell, { call: land })
    }
  },
  prompt(): string {
    return 'Choose direction to leap'
  },
}

registerClass('com.watabou.pixeldungeon.items.armor.WarriorArmor', WarriorArmor)
bindLate('WarriorArmor', WarriorArmor)
