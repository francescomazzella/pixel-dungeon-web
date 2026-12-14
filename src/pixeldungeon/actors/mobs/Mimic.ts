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
import type { Type } from '@/java/lang'
import { registerClass } from '@/java/registry'
import { Sample } from '@/watabou/noosa/audio/Sample'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Random } from '@/watabou/utils/Random'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { Pushing } from '@/pixeldungeon/effects/Pushing'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { Gold } from '@/pixeldungeon/items/Gold'
import type { Item } from '@/pixeldungeon/items/Item'
import { bindLate, late } from '@/pixeldungeon/late'
import { Level } from '@/pixeldungeon/levels/Level'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { MimicSprite } from '@/pixeldungeon/sprites/MimicSprite'
import type { Char } from '../Char'
import { Mob } from './Mob'

/**
 * The chest that bites back. It carries the loot the heap it replaced held, and
 * drops it when killed.
 */
export class Mimic extends Mob {
  private level = 0

  public items: Item[] | null = null

  constructor() {
    super()

    this.name = 'mimic'
    this.spriteClass = MimicSprite
  }

  private static readonly LEVEL = 'level'
  private static readonly ITEMS = 'items'

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(Mimic.ITEMS, this.items ?? [])
    bundle.put(Mimic.LEVEL, this.level)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    this.items = [...(bundle.getCollection(Mimic.ITEMS) as Item[])]
    this.adjustStats(bundle.getInt(Mimic.LEVEL))
  }

  public override damageRoll(): number {
    return Random.NormalIntRange(idiv(this.HT, 10), idiv(this.HT, 4))
  }

  public override attackSkill(_target: Char): number {
    return 9 + this.level
  }

  public override attackProc(enemy: Char, damage: number): number {
    const hero = Dungeon.hero
    if (hero !== null && enemy === (hero as Char) && Random.Int(3) === 0) {
      const gold = new Gold(Random.IntBetween(idiv(Dungeon.gold, 10), idiv(Dungeon.gold, 2)))
      if (gold.getQuantity() > 0) {
        Dungeon.gold -= gold.getQuantity()
        Dungeon.level.drop(gold, hero.pos).sprite?.drop()
      }
    }
    return super.attackProc(enemy, damage)
  }

  public adjustStats(level: number): void {
    this.level = level

    this.HT = (3 + level) * 4
    this.EXP = 2 + idiv(2 * (level - 1), 5)
    this.defenseSkillBase = idiv(this.attackSkill(null as unknown as Char), 2)

    this.enemySeen = true
  }

  public override die(cause: unknown): void {
    super.die(cause)

    if (this.items !== null) {
      for (const item of this.items) {
        Dungeon.level.drop(item, this.pos).sprite?.drop()
      }
    }
  }

  public override reset(): boolean {
    this.state = this.WANDERING
    return true
  }

  public override description(): string {
    return (
      'Mimics are magical creatures which can take any shape they wish. In dungeons they almost always ' +
      'choose a shape of a treasure chest, because they know how to beckon an adventurer.'
    )
  }

  /**
   * Replaces the heap at `pos` with a mimic holding its items, shoving whatever
   * stands there aside. Returns null when there is nowhere to shove it.
   */
  public static spawnAt(pos: number, items: Item[]): Mimic | null {
    const ch = Actor.findChar(pos)
    if (ch !== null) {
      const candidates: number[] = []
      for (const n of Level.NEIGHBOURS8) {
        const cell = pos + n
        if ((Level.passable[cell] || Level.avoid[cell]) && Actor.findChar(cell) === null) {
          candidates.push(cell)
        }
      }
      if (candidates.length > 0) {
        const newPos = Random.element(candidates)
        Actor.addDelayed(new Pushing(ch, ch.pos, newPos), -1)

        ch.pos = newPos
        // Upstream's own FIXME: a mob needs mobPress, anything else press.
        if (ch instanceof Mob) {
          Dungeon.level.mobPress(ch)
        } else {
          Dungeon.level.press(newPos, ch)
        }
      } else {
        return null
      }
    }

    const m = new Mimic()
    m.items = [...items]
    m.adjustStats(Dungeon.depth)
    m.HP = m.HT
    m.pos = pos
    m.state = m.HUNTING
    GameScene.addMobDelayed(m, 1)

    m.sprite?.turnTo(pos, Dungeon.hero?.pos ?? pos)

    if (Dungeon.visible[m.pos]) {
      CellEmitter.get(pos)?.burst(Speck.factory(Speck.STAR), 10)
      Sample.INSTANCE.play(Assets.SND_MIMIC)
    }

    return m
  }

  private static immunitySet: Set<Type> | null = null

  /**
   * Upstream builds this in a static block; built on first use here, since
   * ScrollOfPsionicBlast comes through `late` (see Goo).
   */
  public override immunities(): Set<Type> {
    if (Mimic.immunitySet === null) {
      Mimic.immunitySet = new Set<Type>([late.ScrollOfPsionicBlast])
    }
    return Mimic.immunitySet
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Mimic', Mimic)
bindLate('Mimic', Mimic)
