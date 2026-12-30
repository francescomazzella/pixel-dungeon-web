/*
 * Pixel Dungeon Web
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
import { Char } from '@/pixeldungeon/actors/Char'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Mob } from '@/pixeldungeon/actors/mobs/Mob'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Level } from '@/pixeldungeon/levels/Level'
import { Ballistica } from '@/pixeldungeon/mechanics/Ballistica'
import { ResultDescriptions } from '@/pixeldungeon/ResultDescriptions'
import { MagicMissile } from '@/pixeldungeon/effects/MagicMissile'
import { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import type { NoArgType } from '@/java/lang'
import { Content } from './Content'
import type { OnHitDef } from './types'

const TXT_BOLT_KILLED = '%s killed you...'

/**
 * A mob built from data alone: what a mod adds without code. Its numbers are
 * Mob's (useDef); what it does comes from the named behaviours in its entry
 * (`ai`, `bolt`, `fleeBelow`, `onHit`).
 *
 * Each id gets its own subclass (`Content.mobClass`), registered under the
 * id, so a save names it and builds it back like any upstream mob.
 *
 * Web addition (PORTING.md, "Divergences"); no upstream counterpart.
 */
export class DataMob extends Mob {
  /** Makes `id`'s mob into an entry's own class. */
  public static classFor(id: string): NoArgType<Mob> {
    const cls = class extends DataMob {
      constructor() {
        super()
        this.useDef(id)
      }
    }
    Object.defineProperty(cls, 'name', { value: id })
    registerClass(id, cls)
    return cls
  }

  private isRanged(): boolean {
    return this.def?.ai === 'ranged' && this.def.bolt !== undefined
  }

  public override canAttack(enemy: Char): boolean {
    return this.isRanged()
      ? Ballistica.cast(this.pos, enemy.pos, false, true) === enemy.pos
      : super.canAttack(enemy)
  }

  public override doAttack(enemy: Char): boolean {
    if (!this.isRanged() || Level.adjacent(this.pos, enemy.pos)) {
      return super.doAttack(enemy)
    }
    const visible = Level.fieldOfView[this.pos] || Level.fieldOfView[enemy.pos]
    const sprite = this.sprite
    if (visible && sprite !== null) {
      if ((sprite as { drawsBolts?: boolean }).drawsBolts === true) {
        // A look's sprite calls onZapComplete when the bolt lands.
        sprite.zap(enemy.pos)
        return false
      }
      // Any other sprite (a game one, named by \`sprite\`) only plays its
      // casting: the bolt is drawn here, or it would never land.
      const parent = sprite.parent
      const missile = this.def?.bolt?.missile
      if (parent !== null && missile !== undefined) {
        sprite.zap(enemy.pos)
        MagicMissile[missile](parent, this.pos, enemy.pos, { call: () => this.onZapComplete() })
        return false
      }
    }
    this.zap()
    return true
  }

  private zap(): void {
    this.spend(this.attackDelay())
    const enemy = this.enemy
    const bolt = this.def?.bolt
    if (enemy === null || bolt === undefined) {
      return
    }
    if (Char.hit(this, enemy, true)) {
      this.applyOnHit(enemy)
      enemy.damage(Random.NormalIntRange(bolt.damage[0], bolt.damage[1]), this)
      if (!enemy.isAlive() && enemy === Dungeon.hero) {
        Dungeon.fail(Utils.format(ResultDescriptions.MOB, Utils.indefinite(this.name), Dungeon.depth))
        GLog.n(TXT_BOLT_KILLED, this.name)
      }
    } else {
      enemy.sprite?.showStatus(CharSprite.NEUTRAL, enemy.defenseVerb())
    }
  }

  /** The sprite's bolt has arrived. */
  public onZapComplete(): void {
    this.zap()
    this.next()
  }

  public override attackProc(enemy: Char, damage: number): number {
    this.applyOnHit(enemy)
    return super.attackProc(enemy, damage)
  }

  private applyOnHit(enemy: Char): void {
    for (const effect of this.def?.onHit ?? []) {
      if (effect.chance === undefined || Random.Float() < effect.chance) {
        DataMob.lay(enemy, effect)
      }
    }
  }

  private static lay(target: Char, effect: OnHitDef): void {
    const cls = Content.classOf<NoArgType<Buff>>(effect.buff)
    if (effect.duration === undefined) {
      Buff.affect(target, cls)
      return
    }
    // A buff that counts its own strength down (poison, burning) takes it
    // through `set`; one with a plain duration is prolonged.
    if (typeof (cls.prototype as { set?: unknown }).set === 'function') {
      ;(Buff.affect(target, cls) as unknown as { set(n: number): void } | null)?.set(effect.duration)
    } else {
      Buff.prolong(target, cls, effect.duration)
    }
  }

  public override damage(dmg: number, src: unknown): void {
    super.damage(dmg, src)
    const fleeBelow = this.def?.fleeBelow
    if (
      fleeBelow !== undefined &&
      this.isAlive() &&
      this.HP < this.HT * fleeBelow &&
      this.state !== this.FLEEING
    ) {
      this.state = this.FLEEING
    }
  }
}

Content.useDataMobs(DataMob.classFor)
