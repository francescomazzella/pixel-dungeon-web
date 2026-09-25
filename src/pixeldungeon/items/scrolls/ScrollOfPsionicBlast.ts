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

import { idiv } from '@/java/lang'
import { registerClass } from '@/java/registry'
import { bindLate } from '@/pixeldungeon/late'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Random } from '@/watabou/utils/Random'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Blindness } from '@/pixeldungeon/actors/buffs/Blindness'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Invisibility } from '@/pixeldungeon/actors/buffs/Invisibility'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Item } from '@/pixeldungeon/items/Item'
import { Level } from '@/pixeldungeon/levels/Level'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { Scroll } from './Scroll'

export class ScrollOfPsionicBlast extends Scroll {
  constructor() {
    super()
    this.name = 'Scroll of Psionic Blast'
  }

  protected override doRead(): void {
    const user = Item.curUser as Hero

    GameScene.flash(0xffffff)

    Sample.INSTANCE.play(Assets.SND_BLAST)
    Invisibility.dispel()

    for (const mob of [...Dungeon.level.mobs]) {
      if (Level.fieldOfView[mob.pos]) {
        Buff.prolong(mob, Blindness, Random.IntBetween(3, 6))
        mob.damage(Random.IntRange(1, idiv(mob.HT * 2, 3)), this)
      }
    }

    Buff.prolong(user, Blindness, Random.IntBetween(3, 6))
    Dungeon.observe()

    this.setKnown()

    this.readAnimation()
  }

  public override desc(): string {
    return (
      'This scroll contains destructive energy, that can be psionically channeled to inflict a ' +
      'massive damage to all creatures within a field of view. An accompanying flash of light will ' +
      'temporarily blind everybody in the area of effect including the reader of the scroll.'
    )
  }

  public override price(): number {
    return this.isKnown() ? 80 * this.quantity : super.price()
  }
}

registerClass('com.watabou.pixeldungeon.items.scrolls.ScrollOfPsionicBlast', ScrollOfPsionicBlast)

// Goo's resistances reach this through `late`; see late.ts.
bindLate('ScrollOfPsionicBlast', ScrollOfPsionicBlast)
