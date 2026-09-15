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

import { Image } from '@/watabou/noosa/Image'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Icons } from './Icons'

/** The spinner in the corner while the hero is busy and input is ignored. */
export class BusyIndicator extends Image {
  constructor() {
    super()
    this.copy(Icons.get('BUSY'))

    this.origin.set(this.width / 2, this.height / 2)
    this.angularSpeed = 720
  }

  public override update(): void {
    super.update()
    const hero = Dungeon.hero
    this.visible = hero !== null && hero.isAlive() && !hero.ready
  }
}
