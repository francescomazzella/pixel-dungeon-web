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
import { notPorted, skipped } from '@/java/notPorted'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Level } from '@/pixeldungeon/levels/Level'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import type { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { Actor } from './Actor'
import { Buff } from './buffs/Buff'

/**
 * PARTIAL PORT — vertical slice.
 *
 * Ported: position and movement, the buff collection, damage and death, and the
 * turn hooks. Not ported: `attack` and the buff-specific sprite reactions, both
 * of which need the concrete buff classes, `Hero`'s weapons and `Bestiary`.
 */
export abstract class Char extends Actor {
  protected static readonly TXT_HIT = '%s hit %s'
  protected static readonly TXT_KILL = '%s killed you...'
  protected static readonly TXT_DEFEAT = '%s defeated %s'

  private static readonly TXT_OUT_OF_PARALYSIS = 'The pain snapped %s out of paralysis'

  public pos = 0

  public sprite: CharSprite | null = null

  public name = 'mob'

  public HT = 0
  public HP = 0

  protected baseSpeed = 1

  public paralysed = false
  public rooted = false
  public flying = false
  public invisible = 0

  public viewDistance = 8

  private buffSet = new Set<Buff>()

  protected override act(): boolean {
    Dungeon.level.updateFieldOfView(this)
    return false
  }

  private static readonly POS = 'pos'
  private static readonly TAG_HP = 'HP'
  private static readonly TAG_HT = 'HT'
  private static readonly BUFFS = 'buffs'

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)

    bundle.put(Char.POS, this.pos)
    bundle.put(Char.TAG_HP, this.HP)
    bundle.put(Char.TAG_HT, this.HT)
    bundle.put(Char.BUFFS, this.buffSet)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)

    this.pos = bundle.getInt(Char.POS)
    this.HP = bundle.getInt(Char.TAG_HP)
    this.HT = bundle.getInt(Char.TAG_HT)

    for (const b of bundle.getCollection(Char.BUFFS)) {
      if (b !== null) {
        ;(b as Buff).attachTo(this)
      }
    }
  }

  public attack(enemy: Char): boolean {
    notPorted('Char.attack (needs weapons, Bestiary and the damage buffs)')
  }

  public static hit(attacker: Char, defender: Char, magic: boolean): boolean {
    const acuRoll = Random.FloatMax(attacker.attackSkill(defender))
    const defRoll = Random.FloatMax(defender.defenseSkill(attacker))
    return (magic ? acuRoll * 2 : acuRoll) >= defRoll
  }

  public attackSkill(target: Char): number {
    return 0
  }

  public defenseSkill(enemy: Char): number {
    return 0
  }

  public defenseVerb(): string {
    return 'dodged'
  }

  public dr(): number {
    return 0
  }

  public damageRoll(): number {
    return 1
  }

  public attackProc(enemy: Char, damage: number): number {
    return damage
  }

  public defenseProc(enemy: Char, damage: number): number {
    return damage
  }

  public speed(): number {
    // Upstream halves this while Crippled.
    skipped('Char.speed (Cripple)')
    return this.baseSpeed
  }

  public damage(dmg: number, src: unknown): void {
    if (this.HP <= 0) {
      return
    }

    // Upstream also detaches Frost, checks immunities/resistances by source
    // class, and can shake off Paralysis. Those need the concrete buffs.
    skipped('Char.damage (Frost/Paralysis, immunities, resistances)')

    this.HP -= dmg
    if (dmg > 0 || src instanceof Char) {
      this.sprite?.showStatus(this.HP > this.HT / 2 ? 0xff8800 : 0xff0000, String(dmg))
    }
    if (this.HP <= 0) {
      this.die(src)
    }
  }

  public destroy(): void {
    this.HP = 0
    Actor.remove(this)
    Actor.freeCell(this.pos)
  }

  public die(src: unknown): void {
    this.destroy()
    this.sprite?.die()
  }

  public isAlive(): boolean {
    return this.HP > 0
  }

  protected override spend(time: number): void {
    // Upstream scales by Slow (x0.5) and Speed (x2).
    skipped('Char.spend (Slow/Speed)')
    super.spend(time)
  }

  public buffs(): Set<Buff> {
    return this.buffSet
  }

  /** Upstream `buffs( Class<T> )`. */
  public buffsOf<T extends Buff>(c: NoArgType<T>): Set<T> {
    const filtered = new Set<T>()
    for (const b of this.buffSet) {
      if (b instanceof (c as unknown as Type)) {
        filtered.add(b as T)
      }
    }
    return filtered
  }

  public buff<T extends Buff>(c: NoArgType<T>): T | null {
    for (const b of this.buffSet) {
      if (b instanceof (c as unknown as Type)) {
        return b as T
      }
    }
    return null
  }

  public isCharmedBy(ch: Char): boolean {
    skipped('Char.isCharmedBy (Charm)')
    return false
  }

  public add(buff: Buff): void {
    this.buffSet.add(buff)
    Actor.add(buff)

    if (this.sprite !== null) {
      // Upstream branches over ~15 concrete buffs to pick a status message and
      // sprite state here.
      skipped('Char.add buff sprite reactions')
    }
  }

  /** Upstream `remove( Buff )`. */
  public remove(buff: Buff): void {
    this.buffSet.delete(buff)
    Actor.remove(buff)

    skipped('Char.remove buff sprite reactions')
  }

  /** Upstream `remove( Class<? extends Buff> )`. */
  public removeByClass(buffClass: NoArgType<Buff>): void {
    for (const buff of this.buffsOf(buffClass)) {
      this.remove(buff)
    }
  }

  protected override onRemove(): void {
    for (const buff of [...this.buffSet]) {
      buff.detach()
    }
  }

  public updateSpriteState(): void {
    skipped('Char.updateSpriteState')
  }

  public stealth(): number {
    return 0
  }

  public move(step: number): void {
    // Upstream first randomises the step while Vertigo is active.
    skipped('Char.move (Vertigo)')

    if (Dungeon.level.map[this.pos] === Terrain.OPEN_DOOR) {
      skipped('Char.move Door.leave')
    }

    this.pos = step

    if (this.flying && Dungeon.level.map[this.pos] === Terrain.DOOR) {
      skipped('Char.move Door.enter')
    }

    if (this !== (Dungeon.hero as unknown as Char) && this.sprite !== null) {
      this.sprite.visible = Dungeon.visible[this.pos]
    }
  }

  public distance(other: Char): number {
    return Level.distance(this.pos, other.pos)
  }

  public onMotionComplete(): void {
    this.next()
  }

  public onAttackComplete(): void {
    this.next()
  }

  public onOperateComplete(): void {
    this.next()
  }

  private static readonly EMPTY = new Set<Type>()

  public resistances(): Set<Type> {
    return Char.EMPTY
  }

  public immunities(): Set<Type> {
    return Char.EMPTY
  }
}
