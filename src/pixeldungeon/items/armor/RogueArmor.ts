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
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Blindness } from '@/pixeldungeon/actors/buffs/Blindness'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { WandOfBlink } from '@/pixeldungeon/items/wands/WandOfBlink'
import { Level } from '@/pixeldungeon/levels/Level'
import { bindLate } from '@/pixeldungeon/late'
import type { CellSelectorListener } from '@/pixeldungeon/scenes/CellSelector'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { ClassArmor } from './ClassArmor'

const TXT_FOV = 'You can only jump to an empty location in your field of view'
const TXT_NOT_ROGUE = 'Only rogues can use this armor!'

const AC_SPECIAL = 'SMOKE BOMB'

/** The rogue's: a smoke bomb that blinds whoever sees him, and a jump away. */
export class RogueArmor extends ClassArmor {
  constructor() {
    super()

    this.name = 'rogue garb'
    this.image = ItemSpriteSheet.ARMOR_ROGUE
  }

  public special(): string {
    return AC_SPECIAL
  }

  public doSpecial(): void {
    GameScene.selectCell(teleporter)
  }

  public override doEquip(hero: Hero): boolean {
    if (hero.heroClass === 'ROGUE') {
      return super.doEquip(hero)
    }
    GLog.w(TXT_NOT_ROGUE)
    return false
  }

  public override desc(): string {
    return (
      'Wearing this dark garb, a rogue can perform a trick, that is called "smoke bomb" ' +
      '(though no real explosives are used): he blinds enemies who could see him and jumps aside.'
    )
  }

  /** Upstream's `curUser`, read by the module-level teleporter. */
  public static user(): Hero {
    return RogueArmor.curUser as Hero
  }
}

const teleporter: CellSelectorListener = {
  onSelect(target: number | null): void {
    if (target === null) {
      return
    }

    if (
      !Level.fieldOfView[target] ||
      !(Level.passable[target] || Level.avoid[target]) ||
      Actor.findChar(target) !== null
    ) {
      GLog.w(TXT_FOV)
      return
    }

    const user = RogueArmor.user()
    user.HP -= toInt(user.HP / 3)

    for (const mob of Dungeon.level.mobs) {
      if (Level.fieldOfView[mob.pos]) {
        Buff.prolong(mob, Blindness, 2)
        mob.state = mob.WANDERING
        mob.sprite?.emitter()?.burst(Speck.factory(Speck.LIGHT), 4)
      }
    }

    WandOfBlink.appear(user, target)
    CellEmitter.get(target)?.burst(Speck.factory(Speck.WOOL), 10)
    Sample.INSTANCE.play(Assets.SND_PUFF)
    Dungeon.level.press(target, user)
    Dungeon.observe()

    user.spendAndNext(Actor.TICK)
  },
  prompt(): string {
    return 'Choose a location to jump to'
  },
}

registerClass('com.watabou.pixeldungeon.items.armor.RogueArmor', RogueArmor)
bindLate('RogueArmor', RogueArmor)
