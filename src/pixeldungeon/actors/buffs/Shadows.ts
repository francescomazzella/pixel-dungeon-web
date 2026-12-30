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
import type { Bundle } from '@/watabou/utils/Bundle'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Char } from '@/pixeldungeon/actors/Char'
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { bindLate } from '@/pixeldungeon/late'
import { Buff } from './Buff'
import { Invisibility } from './Invisibility'
import { text } from '@/pixeldungeon/content/Strings'

const LEFT = 'left'

/**
 * Shadowmelded: the invisibility of standing in deep foliage. It lasts while
 * the hero keeps still in it with no enemy in sight, blinds him to everything
 * beyond his own cell, and slows his hunger.
 */
export class Shadows extends Invisibility {
  protected left = 0

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(LEFT, this.left)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    this.left = bundle.getFloat(LEFT)
  }

  public override attachTo(target: Char): boolean {
    if (!super.attachTo(target)) {
      return false
    }
    Sample.INSTANCE.play(Assets.SND_MELD)
    Dungeon.observe()
    return true
  }

  public override detach(): void {
    super.detach()
    Dungeon.observe()
  }

  /** It fades two ticks at a time, and at once if an enemy comes into view. */
  public override act(): boolean {
    if (this.target.isAlive()) {
      this.spend(Buff.TICK * 2)
      if (--this.left <= 0 || (Dungeon.hero?.countVisibleEnemies() ?? 0) > 0) {
        this.detach()
      }
    } else {
      this.detach()
    }
    return true
  }

  public prolong(): void {
    this.left = 2
  }

  public override icon(): number {
    return BuffIndicator.SHADOWS
  }

  public override toString(): string {
    return text('actors.buffs.Shadows.toString')
  }
}

registerClass('com.watabou.pixeldungeon.actors.buffs.Shadows', Shadows)
bindLate('Shadows', Shadows)
