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
import { AlphaTweener } from '@/watabou/noosa/tweeners/AlphaTweener'
import type { Callback } from '@/watabou/utils/misc'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { bindLate } from '@/pixeldungeon/late'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Char } from '@/pixeldungeon/actors/Char'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { MagicMissile } from '@/pixeldungeon/effects/MagicMissile'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { Item } from '@/pixeldungeon/items/Item'
import { Ballistica } from '@/pixeldungeon/mechanics/Ballistica'
import { Wand } from './Wand'

/** Teleports the hero along the line of fire, as far as the wand's level allows. */
export class WandOfBlink extends Wand {
  constructor() {
    super()

    this.name = 'Wand of Blink'
  }

  protected override onZap(cell: number): void {
    const level = this.power()

    if (Ballistica.distance > level + 4) {
      cell = Ballistica.trace[level + 3]
    } else if (Actor.findChar(cell) !== null && Ballistica.distance > 1) {
      cell = Ballistica.trace[Ballistica.distance - 2]
    }

    const user = Item.curUser as Hero
    if (user.sprite !== null) {
      user.sprite.visible = true
    }
    WandOfBlink.appear(Dungeon.hero as Char, cell)
    Dungeon.observe()
  }

  protected override fx(cell: number, callback: Callback): void {
    const user = Item.curUser as Hero
    MagicMissile.whiteLight(user.sprite!.parent!, user.pos, cell, callback)
    Sample.INSTANCE.play(Assets.SND_ZAP)
    if (user.sprite !== null) {
      user.sprite.visible = false
    }
  }

  /** Puts `ch` on `pos` at once, fading it in with a glint. Also the teleport scroll's landing. */
  public static appear(ch: Char, pos: number): void {
    const sprite = ch.sprite
    sprite?.interruptMotion()

    ch.move(pos)
    sprite?.place(pos)

    if (sprite !== null) {
      if (ch.invisible === 0) {
        sprite.setAlpha(0)
        sprite.parent?.add(new AlphaTweener(sprite, 1, 0.4))
      }

      sprite.emitter()?.start(Speck.factory(Speck.LIGHT), 0.2, 3)
    }
    Sample.INSTANCE.play(Assets.SND_TELEPORT)
  }

  public override desc(): string {
    return (
      'This wand will allow you to teleport in the chosen direction. ' +
      'Creatures and inanimate obstructions will block the teleportation.'
    )
  }
}

registerClass('com.watabou.pixeldungeon.items.wands.WandOfBlink', WandOfBlink)

bindLate('WandOfBlink', WandOfBlink)
