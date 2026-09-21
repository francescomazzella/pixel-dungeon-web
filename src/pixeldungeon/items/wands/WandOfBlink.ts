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

import { Sample } from '@/watabou/noosa/audio/Sample'
import { AlphaTweener } from '@/watabou/noosa/tweeners/AlphaTweener'
import { Assets } from '@/pixeldungeon/Assets'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Speck } from '@/pixeldungeon/effects/Speck'

/**
 * PARTIAL PORT — only the static `appear`, which the teleportation scroll
 * shares. The wand itself needs the `Wand` base and the wands package; it
 * does not extend anything yet, and it is not registered for saves.
 */
export class WandOfBlink {
  private constructor() {}

  /** Puts `ch` on `pos` at once, fading it in with a glint. */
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
}
