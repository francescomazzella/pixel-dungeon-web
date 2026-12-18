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

import { skipped } from '@/java/notPorted'
import { registerClass } from '@/java/registry'
import { AlphaTweener } from '@/watabou/noosa/tweeners/AlphaTweener'
import type { Bundle } from '@/watabou/utils/Bundle'
import type { Type } from '@/java/lang'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { bindLate, late } from '@/pixeldungeon/late'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Terror } from '@/pixeldungeon/actors/buffs/Terror'
import { ShadowParticle } from '@/pixeldungeon/effects/particles/ShadowParticle'
import { Level } from '@/pixeldungeon/levels/Level'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { WraithSprite } from '@/pixeldungeon/sprites/WraithSprite'
import type { Char } from '../Char'
import { Mob } from './Mob'

/**
 * The spirit a disturbed tomb lets out: one hit point, but almost impossible
 * to land a blow on.
 */
export class Wraith extends Mob {
  private static readonly SPAWN_DELAY = 2

  private level = 0

  constructor() {
    super()

    this.name = 'wraith'
    this.spriteClass = WraithSprite

    this.HP = this.HT = 1
    this.EXP = 0

    this.flying = true
  }

  private static readonly LEVEL = 'level'

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(Wraith.LEVEL, this.level)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    this.level = bundle.getInt(Wraith.LEVEL)
    this.adjustStats(this.level)
  }

  public override damageRoll(): number {
    return Random.NormalIntRange(1, 3 + this.level)
  }

  public override attackSkill(_target: Char): number {
    return 10 + this.level
  }

  public adjustStats(level: number): void {
    this.level = level
    this.defenseSkillBase = this.attackSkill(null as unknown as Char) * 5
    this.enemySeen = true
  }

  public override defenseVerb(): string {
    return 'evaded'
  }

  public override reset(): boolean {
    this.state = this.WANDERING
    return true
  }

  public override description(): string {
    return (
      'A wraith is a vengeful spirit of a sinner, whose grave or tomb was disturbed. ' +
      'Being an ethereal entity, it is very hard to hit with a regular weapon.'
    )
  }

  public static spawnAround(pos: number): void {
    for (const n of Level.NEIGHBOURS4) {
      const cell = pos + n
      if (Level.passable[cell] && Actor.findChar(cell) === null) {
        Wraith.spawnAt(cell)
      }
    }
  }

  public static spawnAt(pos: number): Wraith | null {
    if (Level.passable[pos] && Actor.findChar(pos) === null) {
      const w = new Wraith()
      w.adjustStats(Dungeon.depth)
      w.pos = pos
      w.state = w.HUNTING
      GameScene.addMobDelayed(w, Wraith.SPAWN_DELAY)

      const sprite = w.sprite
      if (sprite !== null) {
        sprite.setAlpha(0)
        sprite.parent?.add(new AlphaTweener(sprite, 1, 0.5))
        sprite.emitter()?.burst(ShadowParticle.CURSE, 5)
      }

      return w
    } else {
      return null
    }
  }

  // Lazy, not a static initialiser: the enchantments are bound through
  // `late` and their modules have not loaded when this one is evaluated.
  private static immunitySet: Set<Type> | null = null

  /** Upstream also lists the Death enchantment, which is not ported. */
  public override immunities(): Set<Type> {
    if (Wraith.immunitySet === null) {
      Wraith.immunitySet = new Set<Type>([late.Death, Terror])
    }
    return Wraith.immunitySet
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Wraith', Wraith)
bindLate('Wraith', Wraith)
