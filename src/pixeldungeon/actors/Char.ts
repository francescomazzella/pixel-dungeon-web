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

import { Charm } from '@/pixeldungeon/actors/buffs/Charm'
import { idiv, type AbstractType, type NoArgType, type Type } from '@/java/lang'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Random } from '@/watabou/utils/Random'
import { Camera } from '@/watabou/noosa/Camera'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { GameMath } from '@/watabou/utils/misc'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { PoisonParticle } from '@/pixeldungeon/effects/particles/PoisonParticle'
import { late, optionalLate } from '@/pixeldungeon/late'
import { ResultDescriptions } from '@/pixeldungeon/ResultDescriptions'
import { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Level } from '@/pixeldungeon/levels/Level'
import { Door } from '@/pixeldungeon/levels/features/Door'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { Actor } from './Actor'
// The buffs Char reacts to when one is attached or removed. These import Char
// as a type only, so they add no runtime edge back.
import { Amok } from './buffs/Amok'
import { Bleeding } from './buffs/Bleeding'
import { Buff } from './buffs/Buff'
import { Cripple } from '@/pixeldungeon/actors/buffs/Cripple'
import { Burning } from './buffs/Burning'
import { Frost } from './buffs/Frost'
import { Invisibility } from './buffs/Invisibility'
import { Paralysis } from './buffs/Paralysis'
import { Slow } from './buffs/Slow'
import { Speed } from './buffs/Speed'
import { Poison } from './buffs/Poison'
import { Levitation } from './buffs/Levitation'
import { MindVision } from './buffs/MindVision'
import { Roots } from './buffs/Roots'
import { Sleep } from './buffs/Sleep'
import { Terror } from './buffs/Terror'
import { Vertigo } from './buffs/Vertigo'
import { text } from '@/pixeldungeon/content/Strings'

/**
 * Anything that lives on the map: position and movement, attacking and being
 * hit, buffs and the sprite reactions they bring, damage and death.
 */
export abstract class Char extends Actor {
  protected static get TXT_HIT(): string {
    return text('actors.Char.TXT_HIT')
  }

  protected static get TXT_KILL(): string {
    return text('actors.Char.TXT_KILL')
  }

  protected static get TXT_DEFEAT(): string {
    return text('actors.Char.TXT_DEFEAT')
  }

  private static get TXT_YOU_MISSED(): string {
    return text('actors.Char.TXT_YOU_MISSED')
  }

  private static get TXT_SMB_MISSED(): string {
    return text('actors.Char.TXT_SMB_MISSED')
  }

  private static get TXT_OUT_OF_PARALYSIS(): string {
    return text('actors.Char.TXT_OUT_OF_PARALYSIS')
  }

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

  public override asChar(): Char {
    return this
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

  /** One melee exchange: roll to hit, roll damage against armour, apply it. */
  public attack(enemy: Char): boolean {
    const visibleFight = Dungeon.visible[this.pos] || Dungeon.visible[enemy.pos]

    if (Char.hit(this, enemy, false)) {
      if (visibleFight) {
        GLog.i(Char.TXT_HIT, this.name, enemy.name)
      }

      // A sniper's missile finds the weak point: armour counts for nothing.
      // Upstream marks this FIXME too. Hero comes through `late`.
      const sniping = this instanceof late.Hero && this.rangedWeapon !== null && this.subClass === 'SNIPER'
      const dr = sniping ? 0 : Random.IntRange(0, enemy.dr())

      const dmg = this.damageRoll()
      let effectiveDamage = Math.max(dmg - dr, 0)

      effectiveDamage = this.attackProc(enemy, effectiveDamage)
      effectiveDamage = enemy.defenseProc(this, effectiveDamage)
      enemy.damage(effectiveDamage, this)

      if (visibleFight) {
        Sample.INSTANCE.play(Assets.SND_HIT, 1, 1, Random.FloatRange(0.8, 1.25))
      }

      if (enemy === (Dungeon.hero as Char | null)) {
        Dungeon.hero?.interrupt()
        // `HT / 4` is integer division upstream.
        const quarter = idiv(enemy.HT, 4)
        if (quarter > 0 && effectiveDamage > quarter) {
          Camera.main.shake(GameMath.gate(1, effectiveDamage / quarter, 5), 0.3)
        }
      }

      if (this.sprite !== null) {
        enemy.sprite?.bloodBurstA(this.sprite.center(), effectiveDamage)
      }
      enemy.sprite?.flash()

      if (!enemy.isAlive() && visibleFight) {
        if (enemy === (Dungeon.hero as Char | null)) {
          // Upstream's killerGlyph branch is commented out (its own FIXME).
          if (late.Bestiary.isBoss(this)) {
            Dungeon.fail(Utils.format(ResultDescriptions.BOSS, this.name, Dungeon.depth))
          } else {
            Dungeon.fail(Utils.format(ResultDescriptions.MOB, Utils.indefinite(this.name), Dungeon.depth))
          }

          GLog.n(Char.TXT_KILL, this.name)
        } else {
          GLog.i(Char.TXT_DEFEAT, this.name, enemy.name)
        }
      }

      return true
    } else {
      if (visibleFight) {
        const defense = enemy.defenseVerb()
        enemy.sprite?.showStatus(CharSprite.NEUTRAL, defense)
        if (this === (Dungeon.hero as Char | null)) {
          GLog.i(Char.TXT_YOU_MISSED, enemy.name, defense)
        } else {
          GLog.i(Char.TXT_SMB_MISSED, enemy.name, defense, this.name)
        }

        Sample.INSTANCE.play(Assets.SND_MISS)
      }

      return false
    }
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
    return text('actors.Char.defenseVerb')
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
    return this.buff(Cripple) === null ? this.baseSpeed : this.baseSpeed * 0.5
  }

  public damage(dmg: number, src: unknown): void {
    if (this.HP <= 0) {
      return
    }

    Buff.detachFrom(this, Frost)

    const srcClass = (src as object).constructor as Type
    if (this.immunities().has(srcClass)) {
      dmg = 0
    } else if (this.resistances().has(srcClass)) {
      dmg = Random.IntRange(0, dmg)
    }

    if (this.buff(Paralysis) !== null) {
      if (Random.Int(dmg) >= Random.Int(this.HP)) {
        Buff.detachFrom(this, Paralysis)
        if (Dungeon.visible[this.pos]) {
          GLog.i(Char.TXT_OUT_OF_PARALYSIS, this.name)
        }
      }
    }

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
    let timeScale = 1
    if (this.buff(Slow) !== null) {
      timeScale *= 0.5
    }
    if (this.buff(Speed) !== null) {
      timeScale *= 2.0
    }

    super.spend(time / timeScale)
  }

  public buffs(): Set<Buff> {
    return this.buffSet
  }

  /**
   * Upstream `buffs( Class<T> )`.
   *
   * Takes an AbstractType, not a NoArgType: this only ever tests `instanceof`,
   * and a ring's buff is built with the ring, so it has no no-arg constructor.
   */
  public buffsOf<T extends Buff>(c: AbstractType<T>): Set<T> {
    const filtered = new Set<T>()
    for (const b of this.buffSet) {
      if (b instanceof (c as unknown as Type)) {
        filtered.add(b as T)
      }
    }
    return filtered
  }

  public buff<T extends Buff>(c: AbstractType<T>): T | null {
    for (const b of this.buffSet) {
      if (b instanceof (c as unknown as Type)) {
        return b as T
      }
    }
    return null
  }

  public isCharmedBy(ch: Char): boolean {
    const chID = ch.id()
    for (const b of this.buffs()) {
      if (b instanceof Charm && b.object === chID) {
        return true
      }
    }
    return false
  }

  public add(buff: Buff): void {
    this.buffSet.add(buff)
    Actor.add(buff)

    const sprite = this.sprite
    if (sprite !== null) {
      // The chain is upstream's, in its order.
      if (buff instanceof Poison) {
        CellEmitter.center(this.pos)?.burst(PoisonParticle.SPLASH, 5)
        sprite.showStatus(CharSprite.NEGATIVE, text('actors.Char.add.status1'))
      } else if (buff instanceof Amok) {
        sprite.showStatus(CharSprite.NEGATIVE, text('actors.Char.add.status2'))
      } else if (buff instanceof Slow) {
        sprite.showStatus(CharSprite.NEGATIVE, text('actors.Char.add.status3'))
      } else if (buff instanceof MindVision) {
        sprite.showStatus(CharSprite.POSITIVE, text('actors.Char.add.status4'))
        sprite.showStatus(CharSprite.POSITIVE, text('actors.Char.add.status5'))
      } else if (buff instanceof Paralysis) {
        sprite.add('PARALYSED')
        sprite.showStatus(CharSprite.NEGATIVE, text('actors.Char.add.status6'))
      } else if (buff instanceof Terror) {
        sprite.showStatus(CharSprite.NEGATIVE, text('actors.Char.add.status7'))
      } else if (buff instanceof Roots) {
        sprite.showStatus(CharSprite.NEGATIVE, text('actors.Char.add.status8'))
      } else if (buff instanceof Cripple) {
        sprite.showStatus(CharSprite.NEGATIVE, text('actors.Char.add.status9'))
      } else if (buff instanceof Bleeding) {
        sprite.showStatus(CharSprite.NEGATIVE, text('actors.Char.add.status10'))
      } else if (buff instanceof Vertigo) {
        sprite.showStatus(CharSprite.NEGATIVE, text('actors.Char.add.status11'))
      } else if (buff instanceof Sleep) {
        sprite.idle()
      } else if (buff instanceof Burning) {
        sprite.add('BURNING')
      } else if (buff instanceof Levitation) {
        sprite.add('LEVITATING')
      } else if (buff instanceof Frost) {
        sprite.add('FROZEN')
      } else if (buff instanceof Invisibility) {
        // Shadowmelding is invisibility without the announcement.
        const shadows = optionalLate('Shadows')
        if (shadows === null || !(buff instanceof shadows)) {
          sprite.showStatus(CharSprite.POSITIVE, text('actors.Char.add.status12'))
        }
        sprite.add('INVISIBLE')
      }
    }
  }

  /** Upstream `remove( Buff )`. */
  public remove(buff: Buff): void {
    this.buffSet.delete(buff)
    Actor.remove(buff)

    const sprite = this.sprite
    if (sprite !== null) {
      if (buff instanceof Burning) {
        sprite.remove('BURNING')
      } else if (buff instanceof Levitation) {
        sprite.remove('LEVITATING')
      } else if (buff instanceof Invisibility && this.invisible <= 0) {
        sprite.remove('INVISIBLE')
      } else if (buff instanceof Paralysis) {
        sprite.remove('PARALYSED')
      } else if (buff instanceof Frost) {
        sprite.remove('FROZEN')
      }
    }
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

  /** Puts back the states a sprite shows for this character's buffs -- after a reload, say. */
  public updateSpriteState(): void {
    const sprite = this.sprite
    if (sprite === null) {
      return
    }
    for (const buff of this.buffSet) {
      if (buff instanceof Burning) {
        sprite.add('BURNING')
      } else if (buff instanceof Levitation) {
        sprite.add('LEVITATING')
      } else if (buff instanceof Invisibility) {
        sprite.add('INVISIBLE')
      } else if (buff instanceof Paralysis) {
        sprite.add('PARALYSED')
      } else if (buff instanceof Frost) {
        sprite.add('FROZEN')
      } else if (buff instanceof late.Light) {
        sprite.add('ILLUMINATED')
      }
    }
  }

  public stealth(): number {
    return 0
  }

  public move(step: number): void {
    if (Level.adjacent(step, this.pos) && this.buff(Vertigo) !== null) {
      step = this.pos + Level.NEIGHBOURS8[Random.Int(8)]
      if (!(Level.passable[step] || Level.avoid[step]) || Actor.findChar(step) !== null) {
        return
      }
    }

    if (Dungeon.level.map[this.pos] === Terrain.OPEN_DOOR) {
      Door.leave(this.pos)
    }

    this.pos = step

    if (this.flying && Dungeon.level.map[this.pos] === Terrain.DOOR) {
      Door.enter(this.pos)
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
