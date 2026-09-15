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

import type { BitmapText } from '@/watabou/noosa/BitmapText'
import { Component } from '@/watabou/noosa/ui/Component'
import type { Mob } from '@/pixeldungeon/actors/mobs/Mob'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import type { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { HealthBar } from '@/pixeldungeon/ui/HealthBar'
import { Window } from '@/pixeldungeon/ui/Window'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { WndTitledMessage } from './WndTitledMessage'

/** What the examine tool says about a creature: its portrait, health, buffs and mood. */
export class WndInfoMob extends WndTitledMessage {
  constructor(mob: Mob) {
    super(new MobTitle(mob), WndInfoMob.desc(mob))
  }

  private static desc(mob: Mob): string {
    return mob.description() + '\n\n' + mob.state.status() + '.'
  }
}

class MobTitle extends Component {
  private static readonly GAP = 2

  private image!: CharSprite
  private name!: BitmapText
  private health!: HealthBar
  private buffs!: BuffIndicator

  constructor(mob: Mob) {
    super()

    this.name = PixelScene.createText(Utils.capitalize(mob.name), 9)
    this.name.hardlightColor(Window.TITLE_COLOR)
    this.name.measure()
    this.add(this.name)

    // Upstream `mob.sprite()`, renamed createSprite() here (it shadows Char.sprite).
    this.image = mob.createSprite()
    this.add(this.image)

    this.health = new HealthBar()
    this.health.setLevel(mob.HP / mob.HT)
    this.add(this.health)

    this.buffs = new BuffIndicator(mob)
    this.add(this.buffs)
  }

  protected override layout(): void {
    this.image.x = 0
    this.image.y = Math.max(
      0,
      this.name.getHeight() + MobTitle.GAP + this.health.getHeight() - this.image.height,
    )

    this.name.x = this.image.width + MobTitle.GAP
    this.name.y = this.image.height - this.health.getHeight() - MobTitle.GAP - this.name.baseLine()

    const w = this.width - this.image.width - MobTitle.GAP

    this.health.setRect(
      this.image.width + MobTitle.GAP,
      this.image.height - this.health.getHeight(),
      w,
      this.health.getHeight(),
    )

    this.buffs.setPos(
      this.name.x + this.name.getWidth() + MobTitle.GAP,
      this.name.y + this.name.baseLine() - BuffIndicator.SIZE,
    )

    this.height = this.health.bottom()
  }
}
