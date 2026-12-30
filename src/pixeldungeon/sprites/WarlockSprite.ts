/*
 * Pixel Dungeon
 * Copyright (C) 2012-2015 Oleg Dolya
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

import type { Callback } from '@/watabou/utils/misc'
import { Animation } from '@/watabou/noosa/MovieClip'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Assets } from '@/pixeldungeon/Assets'
import { MagicMissile } from '@/pixeldungeon/effects/MagicMissile'
import { MobSprite } from './MobSprite'
import { registerClass } from '@/java/registry'

export class WarlockSprite extends MobSprite {
  constructor() {
    super()
    this.useLook('sprites.WarlockSprite')

    // Upstream clones the attack animation for the zap; the gesture is the same.
    this.zapAnim = this.anim('attackAnim').clone()

    this.play(this.idleAnim)
  }

  public override zap(cell: number): void {
    const ch = this.ch
    if (ch === null) {
      return
    }

    this.turnTo(ch.pos, cell)
    this.play(this.zapAnim)

    // The bolt lands when the missile arrives, not when the gesture ends.
    const onArrive: Callback = {
      call: () => {
        ;(ch as unknown as { onZapComplete(): void }).onZapComplete()
      },
    }
    if (this.parent !== null) {
      MagicMissile.shadow(this.parent, ch.pos, cell, onArrive)
    } else {
      onArrive.call()
    }

    Sample.INSTANCE.play(Assets.SND_ZAP)
  }

  public override onComplete(anim: Animation): void {
    if (anim === this.zapAnim) {
      this.idle()
    }
    super.onComplete(anim)
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.WarlockSprite', WarlockSprite)
