/*
 * Pixel Dungeon
 * Copyright (C) 2012-2015 Oleg Dolya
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

import type { NoArgType, Type } from '@/java/lang'
import { bindLate } from '@/pixeldungeon/late'
import { Actor } from '../Actor'
import type { Char } from '../Char'

/**
 * A timed or permanent effect attached to a character.
 *
 * A Buff is itself an Actor, so it takes turns: `FlavourBuff`s simply spend
 * their duration and detach, while active ones (Burning, Poison) act each turn.
 */
export class Buff extends Actor {
  public target: Char = null as unknown as Char

  public attachTo(target: Char): boolean {
    if (target.immunities().has(this.constructor as Type)) {
      return false
    }

    this.target = target
    target.add(this)

    return true
  }

  public detach(): void {
    this.target.remove(this)
  }

  protected override act(): boolean {
    this.diactivate()
    return true
  }

  public icon(): number {
    // BuffIndicator.NONE, spelled out: the UI sits downstream of every Actor.
    return -1
  }

  public static append<T extends Buff>(target: Char, buffClass: NoArgType<T>): T | null {
    try {
      const buff = new buffClass()
      buff.attachTo(target)
      return buff
    } catch {
      return null
    }
  }

  /** Upstream `append( target, class, duration )` for FlavourBuffs. */
  public static appendFor<T extends Buff>(target: Char, buffClass: NoArgType<T>, duration: number): T | null {
    const buff = Buff.append(target, buffClass)
    buff?.spendPublic(duration)
    return buff
  }

  public static affect<T extends Buff>(target: Char, buffClass: NoArgType<T>): T | null {
    const buff = target.buff(buffClass)
    if (buff !== null) {
      return buff
    }
    return Buff.append(target, buffClass)
  }

  /** Upstream `affect( target, class, duration )` for FlavourBuffs. */
  public static affectFor<T extends Buff>(target: Char, buffClass: NoArgType<T>, duration: number): T | null {
    const buff = Buff.affect(target, buffClass)
    buff?.spendPublic(duration)
    return buff
  }

  public static prolong<T extends Buff>(target: Char, buffClass: NoArgType<T>, duration: number): T | null {
    const buff = Buff.affect(target, buffClass)
    buff?.postponePublic(duration)
    return buff
  }

  public static detachBuff(buff: Buff | null): void {
    if (buff !== null) {
      buff.detach()
    }
  }

  public static detachFrom(target: Char, cl: NoArgType<Buff>): void {
    Buff.detachBuff(target.buff(cl))
  }

  /**
   * `spend`/`postpone` are protected on Actor, but Buff's static factories call
   * them on another instance — legal in Java, not across instances in TS.
   */
  public spendPublic(time: number): void {
    this.spend(time)
  }

  public postponePublic(time: number): void {
    this.postpone(time)
  }
}

bindLate('Buff', Buff)
