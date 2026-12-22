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
import { Random } from '@/watabou/utils/Random'
import { bindLate } from '@/pixeldungeon/late'
import { SheepSprite } from '@/pixeldungeon/sprites/SheepSprite'
import { NPC } from './NPC'

const QUOTES = ['Baa!', 'Baa?', 'Baa.', 'Baa...']

/** Upstream `WandOfFlock.Sheep`: unkillable, it stands a while and is gone. */
export class Sheep extends NPC {
  public lifespan = 0

  private initialized = false

  constructor() {
    super()

    this.name = 'sheep'
    this.spriteClass = SheepSprite
  }

  protected override act(): boolean {
    if (this.initialized) {
      this.HP = 0

      this.destroy()
      this.sprite?.die()
    } else {
      this.initialized = true
      this.spend(this.lifespan + Random.FloatMax(2))
    }
    return true
  }

  public override damage(_dmg: number, _src: unknown): void {}

  public override description(): string {
    return (
      "This is a magic sheep. What's so magical about it? You can't kill it. " +
      'It will stand there until it magcially fades away, all the while chewing cud with a blank stare.'
    )
  }

  public override interact(): void {
    this.yell(Random.element(QUOTES))
  }
}

registerClass('com.watabou.pixeldungeon.items.wands.WandOfFlock$Sheep', Sheep)
bindLate('Sheep', Sheep)
