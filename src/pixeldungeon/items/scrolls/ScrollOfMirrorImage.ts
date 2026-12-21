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
import { Random } from '@/watabou/utils/Random'
import { Assets } from '@/pixeldungeon/Assets'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Invisibility } from '@/pixeldungeon/actors/buffs/Invisibility'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Item } from '@/pixeldungeon/items/Item'
import { Level } from '@/pixeldungeon/levels/Level'
import { late } from '@/pixeldungeon/late'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { Scroll } from './Scroll'

/**
 * Up to three images of the reader, one on each free cell beside him. Known
 * by reading only if at least one appeared.
 */
export class ScrollOfMirrorImage extends Scroll {
  private static readonly NIMAGES = 3

  constructor() {
    super()
    this.name = 'Scroll of Mirror Image'
  }

  protected override doRead(): void {
    const user = Item.curUser as Hero

    const respawnPoints: number[] = []

    for (let i = 0; i < Level.NEIGHBOURS8.length; i++) {
      const p = user.pos + Level.NEIGHBOURS8[i]
      if (Actor.findChar(p) === null && (Level.passable[p] || Level.avoid[p])) {
        respawnPoints.push(p)
      }
    }

    let nImages = ScrollOfMirrorImage.NIMAGES
    while (nImages > 0 && respawnPoints.length > 0) {
      const index = Random.index(respawnPoints)

      // MirrorImage and WandOfBlink come through `late`: the npcs import Mob,
      // and Generator reaches the scrolls.
      const mob = new late.MirrorImage()
      mob.duplicate(user)
      GameScene.addMob(mob)
      late.WandOfBlink.appear(mob, respawnPoints[index] as number)

      respawnPoints.splice(index, 1)
      nImages--
    }

    if (nImages < ScrollOfMirrorImage.NIMAGES) {
      this.setKnown()
    }

    Sample.INSTANCE.play(Assets.SND_READ)
    Invisibility.dispel()

    this.readAnimation()
  }

  public override desc(): string {
    return 'The incantation on this scroll will create illusionary twins of the reader, which will chase his enemies.'
  }
}

registerClass('com.watabou.pixeldungeon.items.scrolls.ScrollOfMirrorImage', ScrollOfMirrorImage)
