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

import { Game } from '@/watabou/noosa/Game'
import { SkinnedBlock } from '@/watabou/noosa/SkinnedBlock'
import { Component } from '@/watabou/noosa/ui/Component'
import { Assets } from '@/pixeldungeon/Assets'

/** The scrolling arches behind the menus. Two layers, the front twice as fast. */
export class Archs extends Component {
  private static readonly SCROLL_SPEED = 20

  private arcsBg!: SkinnedBlock
  private arcsFg!: SkinnedBlock

  // Static, so the arches keep scrolling from where they were as scenes change.
  private static offsB = 0
  private static offsF = 0

  public reversed = false

  protected override createChildren(): void {
    this.arcsBg = new SkinnedBlock(1, 1, Assets.ARCS_BG)
    this.arcsBg.autoAdjust = true
    this.arcsBg.offsetTo(0, Archs.offsB)
    this.add(this.arcsBg)

    this.arcsFg = new SkinnedBlock(1, 1, Assets.ARCS_FG)
    this.arcsFg.autoAdjust = true
    this.arcsFg.offsetTo(0, Archs.offsF)
    this.add(this.arcsFg)
  }

  protected override layout(): void {
    this.arcsBg.size(this.width, this.height)
    this.arcsBg.offset(this.arcsBg.texture.width / 4 - (this.width % this.arcsBg.texture.width) / 2, 0)

    this.arcsFg.size(this.width, this.height)
    this.arcsFg.offset(this.arcsFg.texture.width / 4 - (this.width % this.arcsFg.texture.width) / 2, 0)
  }

  public override update(): void {
    super.update()

    let shift = Game.elapsed * Archs.SCROLL_SPEED
    if (this.reversed) {
      shift = -shift
    }

    this.arcsBg.offset(0, shift)
    this.arcsFg.offset(0, shift * 2)

    Archs.offsB = this.arcsBg.getOffsetY()
    Archs.offsF = this.arcsFg.getOffsetY()
  }
}
