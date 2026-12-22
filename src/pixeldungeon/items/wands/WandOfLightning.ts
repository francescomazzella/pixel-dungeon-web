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
import { Camera } from '@/watabou/noosa/Camera'
import type { Callback } from '@/watabou/utils/misc'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { ResultDescriptions } from '@/pixeldungeon/ResultDescriptions'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Char } from '@/pixeldungeon/actors/Char'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { Lightning } from '@/pixeldungeon/effects/Lightning'
import { SparkParticle } from '@/pixeldungeon/effects/particles/SparkParticle'
import { Level } from '@/pixeldungeon/levels/Level'
import { LightningTrap } from '@/pixeldungeon/levels/traps/LightningTrap'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Item } from '../Item'
import { Wand } from './Wand'

/**
 * Arcs from whatever it hits to whatever is standing next to that, and on
 * again, weakening each jump. Water conducts it: a target standing in water
 * takes double.
 */
export class WandOfLightning extends Wand {
  constructor() {
    super()

    this.name = 'Wand of Lightning'
  }

  private affected: Char[] = []
  private points: number[] = new Array<number>(20).fill(0)
  private nPoints = 0

  protected override onZap(_cell: number): void {
    // Everything is processed in fx(); this only catches the hero electrocuting
    // himself through the water he is standing in.
    const user = Item.curUser
    if (user !== null && !user.isAlive()) {
      Dungeon.fail(Utils.format(ResultDescriptions.WAND, this.name, Dungeon.depth))
      GLog.n('You killed yourself with your own Wand of Lightning...')
    }
  }

  /** Each arc picks one unaffected neighbour and jumps on with half the force. */
  private hit(ch: Char, damage: number): void {
    if (damage < 1) {
      return
    }

    if (ch === Dungeon.hero) {
      Camera.main?.shake(2, 0.3)
    }

    this.affected.push(ch)
    ch.damage(Level.water[ch.pos] && !ch.flying ? damage * 2 : damage, LightningTrap.LIGHTNING)
    ch.sprite?.centerEmitter()?.burst(SparkParticle.FACTORY, 3)
    ch.sprite?.flash()

    this.points[this.nPoints++] = ch.pos

    const ns = new Set<Char>()
    for (const ofs of Level.NEIGHBOURS8) {
      const n = Actor.findChar(ch.pos + ofs)
      if (n !== null && !this.affected.includes(n)) {
        ns.add(n)
      }
    }

    if (ns.size > 0) {
      this.hit(Random.element([...ns]) as Char, Random.IntBetween(idiv(damage, 2), damage))
    }
  }

  protected override fx(cell: number, callback: Callback): void {
    this.nPoints = 0
    this.points[this.nPoints++] = Dungeon.hero?.pos ?? 0

    const ch = Actor.findChar(cell)
    if (ch !== null) {
      this.affected = []
      const lvl = this.power()
      this.hit(ch, Random.IntBetween(5 + idiv(lvl, 2), 10 + lvl))
    } else {
      this.points[this.nPoints++] = cell
      CellEmitter.center(cell)?.burst(SparkParticle.FACTORY, 3)
    }

    Item.curUser?.sprite?.parent?.add(new Lightning(this.points, this.nPoints, callback))
  }

  public override desc(): string {
    return (
      'This wand conjures forth deadly arcs of electricity, which deal damage ' +
      'to several creatures standing close to each other.'
    )
  }
}

registerClass('com.watabou.pixeldungeon.items.wands.WandOfLightning', WandOfLightning)
