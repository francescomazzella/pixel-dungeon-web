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
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Wound } from '@/pixeldungeon/effects/Wound'
import { Flare } from '@/pixeldungeon/effects/Flare'
import { bindLate } from '@/pixeldungeon/late'
import { Badges } from '@/pixeldungeon/Badges'
import { idiv, type NoArgType, type Type } from '@/java/lang'
import { Content } from '@/pixeldungeon/content/Content'
import type { MobDef, Range } from '@/pixeldungeon/content/types'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Random } from '@/watabou/utils/Random'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Char } from '@/pixeldungeon/actors/Char'
import { Amok } from '@/pixeldungeon/actors/buffs/Amok'
import type { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Sleep } from '@/pixeldungeon/actors/buffs/Sleep'
import { Terror } from '@/pixeldungeon/actors/buffs/Terror'
import { Challenges } from '@/pixeldungeon/Challenges'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Generator, type Category } from '@/pixeldungeon/items/Generator'
import type { Item } from '@/pixeldungeon/items/Item'
import { Level } from '@/pixeldungeon/levels/Level'
import { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Statistics } from '@/pixeldungeon/Statistics'
import { text } from '@/pixeldungeon/content/Strings'

/** Upstream `Mob.AiState`. */
export interface AiState {
  act(enemyInFOV: boolean, justAlerted: boolean): boolean
  status(): string
}

/**
 * A monster, driven by one of five AI states.
 *
 * Asleep until it notices the hero, then hunting; it wanders when it loses the
 * trail, flees when terrified, and does nothing at all when passive.
 *
 * Note: upstream's states are inner classes, which can reach the mob's
 * protected members. TypeScript has no inner classes, so each state takes the
 * mob explicitly and the members they use are public here.
 */
export abstract class Mob extends Char {
  private static get TXT_DIED(): string {
    return text('actors.mobs.Mob.TXT_DIED')
  }

  protected static get TXT_ECHO(): string {
    return text('actors.mobs.Mob.TXT_ECHO')
  }

  protected static get TXT_NOTICE1(): string {
    return text('actors.mobs.Mob.TXT_NOTICE1')
  }

  protected static get TXT_RAGE(): string {
    return text('actors.mobs.Mob.TXT_RAGE')
  }

  protected static get TXT_EXP(): string {
    return text('actors.mobs.Mob.TXT_EXP')
  }

  // Upstream spells this field SLEEPEING; kept so the port stays diffable.
  public SLEEPEING: AiState = new Sleeping(this)
  public HUNTING: AiState = new Hunting(this)
  public WANDERING: AiState = new Wandering(this)
  public FLEEING: AiState = new Fleeing(this)
  public PASSIVE: AiState = new Passive(this)
  public state: AiState = this.SLEEPEING

  /**
   * Web addition (PORTING.md, "Content as data"): AI states of a subclass's
   * own -- a code mod's -- by the tag a save keeps them under.
   */
  private ownStates: Map<string, AiState> | null = null

  /**
   * Adds an AI state of this mob's own, kept in saves as `tag`. Returns it,
   * to keep in a field.
   */
  protected addState<S extends AiState>(tag: string, state: S): S {
    ;(this.ownStates ??= new Map()).set(tag, state)
    return state
  }

  private spriteClassValue: NoArgType<CharSprite> | null = null
  /** A sprite named by data, resolved when first asked for. */
  private spriteId: string | null = null

  public get spriteClass(): NoArgType<CharSprite> {
    if (this.spriteClassValue === null && this.spriteId !== null) {
      this.spriteClassValue = Content.classOf<NoArgType<CharSprite>>(this.spriteId)
    }
    return this.spriteClassValue as NoArgType<CharSprite>
  }

  public set spriteClass(value: NoArgType<CharSprite>) {
    this.spriteClassValue = value
    this.spriteId = null
  }

  /**
   * Web addition (PORTING.md, "Divergences"): this mob's numbers and words, as
   * data (content/). Null for a mob that sets its own, as upstream's did.
   */
  protected def: MobDef | null = null

  /** Takes name, sprite, stats, loot and the rest from the content entry `id`. */
  protected useDef(id: string): void {
    const def = Content.mob(id)
    // A subclass's entry lays over its parent's (Acidic over Scorpio).
    this.def = this.def === null ? def : { ...this.def, ...def }
    if (def.name !== undefined) this.name = def.name
    if (def.look !== undefined) {
      // A look in data: its own sprite class, made for this id.
      this.spriteClassValue = Content.lookClass<NoArgType<CharSprite>>(id)
      this.spriteId = null
    } else if (def.sprite !== undefined) {
      this.spriteClassValue = null
      this.spriteId = def.sprite
    }
    if (def.hp !== undefined) this.HP = this.HT = def.hp
    if (def.defense !== undefined) this.defenseSkillBase = def.defense
    if (def.exp !== undefined) this.EXP = def.exp
    if (def.maxLvl !== undefined) this.maxLvl = def.maxLvl
    if (def.loot !== undefined) {
      this.loot = 'category' in def.loot ? def.loot.category : Content.classOf(def.loot.item)
      this.lootChance = def.loot.chance
    }
    if (def.speed !== undefined) this.baseSpeed = def.speed
    if (def.flying !== undefined) this.flying = def.flying
    if (def.state !== undefined) this.state = this.stateNamed(def.state)
  }

  private stateNamed(name: string): AiState {
    switch (name) {
      case 'HUNTING':
        return this.HUNTING
      case 'WANDERING':
        return this.WANDERING
      case 'FLEEING':
        return this.FLEEING
      case 'PASSIVE':
        return this.PASSIVE
      default:
        return this.SLEEPEING
    }
  }

  /** Whether the content flags this mob a boss (Bestiary.isBoss). */
  public isBoss(): boolean {
    return this.def?.boss === true
  }

  /** A number from the entry's `params`, for behaviour that reads its own. */
  protected param(name: string): number {
    const value = this.def?.params?.[name]
    if (typeof value !== 'number') {
      throw new Error(`Mob "${this.name}" has no number "${name}" in its content`)
    }
    return value
  }

  /** A range from the entry's `params`. */
  protected paramRange(name: string): Range {
    const value = this.def?.params?.[name]
    if (!Array.isArray(value)) {
      throw new Error(`Mob "${this.name}" has no range "${name}" in its content`)
    }
    return value as Range
  }

  public override damageRoll(): number {
    const damage = this.def?.damage
    return damage !== undefined ? Random.NormalIntRange(damage[0], damage[1]) : super.damageRoll()
  }

  public override attackSkill(target: Char): number {
    return this.def?.attack ?? super.attackSkill(target)
  }

  public override dr(): number {
    return this.def?.armor ?? super.dr()
  }

  public override resistances(): Set<Type> {
    const ids = this.def?.resistances
    return ids !== undefined ? (Content.classSet(ids) as Set<Type>) : super.resistances()
  }

  public override immunities(): Set<Type> {
    const ids = this.def?.immunities
    return ids !== undefined ? (Content.classSet(ids) as Set<Type>) : super.immunities()
  }

  public target = -1

  /** Upstream's `defenseSkill` field, renamed: it shadows `Char.defenseSkill()`. */
  protected defenseSkillBase = 0

  protected EXP = 1
  protected maxLvl = 30

  public enemy: Char | null = null
  public enemySeen = false
  protected alerted = false

  public static readonly TIME_TO_WAKE_UP = 1

  public hostile = true

  private static readonly STATE = 'state'
  private static readonly TARGET = 'target'

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)

    if (this.state === this.SLEEPEING) {
      bundle.put(Mob.STATE, Sleeping.TAG)
    } else if (this.state === this.WANDERING) {
      bundle.put(Mob.STATE, Wandering.TAG)
    } else if (this.state === this.HUNTING) {
      bundle.put(Mob.STATE, Hunting.TAG)
    } else if (this.state === this.FLEEING) {
      bundle.put(Mob.STATE, Fleeing.TAG)
    } else if (this.state === this.PASSIVE) {
      bundle.put(Mob.STATE, Passive.TAG)
    } else {
      for (const [tag, state] of this.ownStates ?? []) {
        if (state === this.state) {
          bundle.put(Mob.STATE, tag)
        }
      }
    }
    bundle.put(Mob.TARGET, this.target)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)

    const state = bundle.getString(Mob.STATE)
    if (state === Sleeping.TAG) {
      this.state = this.SLEEPEING
    } else if (state === Wandering.TAG) {
      this.state = this.WANDERING
    } else if (state === Hunting.TAG) {
      this.state = this.HUNTING
    } else if (state === Fleeing.TAG) {
      this.state = this.FLEEING
    } else if (state === Passive.TAG) {
      this.state = this.PASSIVE
    } else {
      this.state = this.ownStates?.get(state) ?? this.state
    }

    this.target = bundle.getInt(Mob.TARGET)
  }

  /**
   * Upstream `sprite()`. Renamed: `Char.sprite` is a field, and a method of the
   * same name shadows it — Java allows both, TypeScript does not.
   */
  public createSprite(): CharSprite {
    return new this.spriteClass()
  }

  protected override act(): boolean {
    super.act()

    const justAlerted = this.alerted
    this.alerted = false

    this.sprite?.hideAlert()

    if (this.paralysed) {
      this.enemySeen = false
      this.spend(Actor.TICK)
      return true
    }

    this.enemy = this.chooseEnemy()

    const enemyInFOV =
      this.enemy !== null &&
      this.enemy.isAlive() &&
      Level.fieldOfView[this.enemy.pos] &&
      this.enemy.invisible <= 0

    return this.state.act(enemyInFOV, justAlerted)
  }

  protected chooseEnemy(): Char | null {
    if (this.buff(Amok) !== null) {
      if (this.enemy === (Dungeon.hero as Char | null) || this.enemy === null) {
        const enemies = new Set<Mob>()
        for (const mob of Dungeon.level.mobs) {
          if (mob !== this && Level.fieldOfView[mob.pos]) {
            enemies.add(mob)
          }
        }
        if (enemies.size > 0) {
          return Random.elementOf(enemies)
        }
      }
    }

    const terror = this.buff(Terror)
    if (terror !== null) {
      const source = Actor.findById(terror.object)?.asChar() ?? null
      if (source !== null) {
        return source
      }
    }

    return this.enemy !== null && this.enemy.isAlive() ? this.enemy : Dungeon.hero
  }

  public moveSprite(from: number, to: number): boolean {
    if (this.sprite === null) {
      return true
    }
    if (this.sprite.isVisible() && (Dungeon.visible[from] || Dungeon.visible[to])) {
      this.sprite.move(from, to)
      return true
    } else {
      this.sprite.place(to)
      return true
    }
  }

  public override add(buff: Buff): void {
    super.add(buff)
    if (buff instanceof Amok) {
      this.sprite?.showStatus(CharSprite.NEGATIVE, Mob.TXT_RAGE)
      this.state = this.HUNTING
    } else if (buff instanceof Terror) {
      this.state = this.FLEEING
    } else if (buff instanceof Sleep) {
      if (this.sprite !== null) {
        new Flare(4, 32).flareColor(0x44ffff, true).show(this.sprite, 2)
      }
      this.state = this.SLEEPEING
      this.postpone(Sleep.SWS)
    }
  }

  public override remove(buff: Buff): void {
    super.remove(buff)
    if (buff instanceof Terror) {
      this.sprite?.showStatus(CharSprite.NEGATIVE, Mob.TXT_RAGE)
      this.state = this.HUNTING
    }
  }

  public canAttack(enemy: Char): boolean {
    return Level.adjacent(this.pos, enemy.pos) && !this.isCharmedBy(enemy)
  }

  public getCloser(target: number): boolean {
    if (this.rooted) {
      return false
    }

    const step = Dungeon.findPath(this, this.pos, target, Level.passable, Level.fieldOfView)
    if (step !== -1) {
      this.move(step)
      return true
    } else {
      return false
    }
  }

  public getFurther(target: number): boolean {
    const step = Dungeon.flee(this, this.pos, target, Level.passable, Level.fieldOfView)
    if (step !== -1) {
      this.move(step)
      return true
    } else {
      return false
    }
  }

  public override move(step: number): void {
    super.move(step)

    if (!this.flying) {
      Dungeon.level.mobPress(this)
    }
  }

  /** Upstream's `spend` is protected; the AI states call it, so it is public here. */
  public override spend(time: number): void {
    super.spend(time)
  }

  protected attackDelay(): number {
    return this.def?.attackDelay ?? 1
  }

  public doAttack(enemy: Char): boolean {
    const visible = Dungeon.visible[this.pos]

    if (visible && this.sprite !== null) {
      this.sprite.attack(enemy.pos)
    } else {
      this.attack(enemy)
    }

    this.spend(this.attackDelay())

    return !visible
  }

  public override onAttackComplete(): void {
    if (this.enemy !== null) {
      this.attack(this.enemy)
    }
    super.onAttackComplete()
  }

  public override defenseSkill(enemy: Char): number {
    return this.enemySeen && !this.paralysed ? this.defenseSkillBase : 0
  }

  public override defenseProc(enemy: Char, damage: number): number {
    // Upstream: an unseen Assassin's strike adds damage and shows a Wound.
    if (
      !this.enemySeen &&
      enemy === (Dungeon.hero as Char | null) &&
      (enemy as Hero).subClass === 'ASSASSIN'
    ) {
      // Upstream's two-argument Random.Int, its top excluded.
      damage += Random.IntBetween(1, damage)
      Wound.hitChar(this)
    }
    return damage
  }

  public aggro(ch: Char): void {
    this.enemy = ch
  }

  public override damage(dmg: number, src: unknown): void {
    Terror.recover(this)

    if (this.state === this.SLEEPEING) {
      this.state = this.WANDERING
    }
    this.alerted = true

    super.damage(dmg, src)
  }

  public override destroy(): void {
    super.destroy()

    Dungeon.level.mobs.delete(this)

    if (Dungeon.hero !== null && Dungeon.hero.isAlive()) {
      if (this.hostile) {
        Statistics.enemiesSlain++
        Badges.validateMonstersSlain()
        Statistics.qualifiedForNoKilling = false

        if (Dungeon.nightMode) {
          Statistics.nightHunt++
        } else {
          Statistics.nightHunt = 0
        }
        Badges.validateNightHunter()
      }

      const exp = this.exp()
      if (exp > 0) {
        Dungeon.hero.sprite?.showStatus(CharSprite.POSITIVE, Mob.TXT_EXP, exp)
        Dungeon.hero.earnExp(exp)
      }
    }
  }

  public exp(): number {
    return Dungeon.hero !== null && Dungeon.hero.lvl <= this.maxLvl ? this.EXP : 0
  }

  public override die(cause: unknown): void {
    super.die(cause)

    if (Dungeon.hero !== null && Dungeon.hero.lvl <= this.maxLvl + 2) {
      this.dropLoot()
    }

    if (Dungeon.hero !== null && Dungeon.hero.isAlive() && !Dungeon.visible[this.pos]) {
      GLog.i(Mob.TXT_DIED)
    }
  }

  protected loot: unknown = null
  protected lootChance = 0

  protected dropLoot(): void {
    if (this.loot !== null && Random.Float() < this.lootChance) {
      // `loot` is a Category name, an item class, or a ready-made item.
      const loot = this.loot
      let item: Item
      if (typeof loot === 'string') {
        item = Generator.random(loot as Category)
      } else if (typeof loot === 'function') {
        item = Generator.random(loot as NoArgType<Item>)
      } else {
        item = loot as Item
      }

      Dungeon.level.drop(item, this.pos).sprite?.drop()
    }
  }

  public reset(): boolean {
    return false
  }

  public beckon(cell: number): void {
    this.notice()

    if (this.state !== this.HUNTING) {
      this.state = this.WANDERING
    }
    this.target = cell
  }

  public description(): string {
    return this.def?.description ?? 'Real description is coming soon!'
  }

  public notice(): void {
    this.sprite?.showAlert()
  }

  public yell(str: string): void {
    GLog.n(text('actors.mobs.Mob.yell.log1'), this.name, str)
  }
}

class Sleeping implements AiState {
  public static readonly TAG = 'SLEEPING'

  constructor(private readonly mob: Mob) {}

  public act(enemyInFOV: boolean, justAlerted: boolean): boolean {
    const mob = this.mob
    const enemy = mob.enemy
    if (
      enemyInFOV &&
      enemy !== null &&
      Random.Int(mob.distance(enemy) + enemy.stealth() + (enemy.flying ? 2 : 0)) === 0
    ) {
      mob.enemySeen = true

      mob.notice()
      mob.state = mob.HUNTING
      mob.target = enemy.pos

      if (Dungeon.isChallenged(Challenges.SWARM_INTELLIGENCE)) {
        for (const other of Dungeon.level.mobs) {
          if (other !== mob) {
            other.beckon(mob.target)
          }
        }
      }

      mob.spend(Mob.TIME_TO_WAKE_UP)
    } else {
      mob.enemySeen = false

      mob.spend(Actor.TICK)
    }
    return true
  }

  public status(): string {
    return Utils.format('This %s is sleeping', this.mob.name)
  }
}

class Wandering implements AiState {
  public static readonly TAG = 'WANDERING'

  constructor(private readonly mob: Mob) {}

  public act(enemyInFOV: boolean, justAlerted: boolean): boolean {
    const mob = this.mob
    const enemy = mob.enemy
    if (
      enemyInFOV &&
      enemy !== null &&
      (justAlerted || Random.Int(idiv(mob.distance(enemy), 2) + enemy.stealth()) === 0)
    ) {
      mob.enemySeen = true

      mob.notice()
      mob.state = mob.HUNTING
      mob.target = enemy.pos
    } else {
      mob.enemySeen = false

      const oldPos = mob.pos
      if (mob.target !== -1 && mob.getCloser(mob.target)) {
        mob.spend(1 / mob.speed())
        return mob.moveSprite(oldPos, mob.pos)
      } else {
        mob.target = Dungeon.level.randomDestination()
        mob.spend(Actor.TICK)
      }
    }
    return true
  }

  public status(): string {
    return Utils.format('This %s is wandering', this.mob.name)
  }
}

class Hunting implements AiState {
  public static readonly TAG = 'HUNTING'

  constructor(private readonly mob: Mob) {}

  public act(enemyInFOV: boolean, justAlerted: boolean): boolean {
    const mob = this.mob
    const enemy = mob.enemy
    mob.enemySeen = enemyInFOV
    if (enemyInFOV && enemy !== null && mob.canAttack(enemy)) {
      return mob.doAttack(enemy)
    } else {
      if (enemyInFOV && enemy !== null) {
        mob.target = enemy.pos
      }

      const oldPos = mob.pos
      if (mob.target !== -1 && mob.getCloser(mob.target)) {
        mob.spend(1 / mob.speed())
        return mob.moveSprite(oldPos, mob.pos)
      } else {
        mob.spend(Actor.TICK)
        mob.state = mob.WANDERING
        mob.target = Dungeon.level.randomDestination()
        return true
      }
    }
  }

  public status(): string {
    return Utils.format('This %s is hunting', this.mob.name)
  }
}

export class Fleeing implements AiState {
  public static readonly TAG = 'FLEEING'

  constructor(protected readonly mob: Mob) {}

  public act(enemyInFOV: boolean, justAlerted: boolean): boolean {
    const mob = this.mob
    const enemy = mob.enemy
    mob.enemySeen = enemyInFOV
    if (enemyInFOV && enemy !== null) {
      mob.target = enemy.pos
    }

    const oldPos = mob.pos
    if (mob.target !== -1 && mob.getFurther(mob.target)) {
      mob.spend(1 / mob.speed())
      return mob.moveSprite(oldPos, mob.pos)
    } else {
      mob.spend(Actor.TICK)
      this.nowhereToRun()

      return true
    }
  }

  protected nowhereToRun(): void {}

  public status(): string {
    return Utils.format('This %s is fleeing', this.mob.name)
  }
}

class Passive implements AiState {
  public static readonly TAG = 'PASSIVE'

  constructor(private readonly mob: Mob) {}

  public act(enemyInFOV: boolean, justAlerted: boolean): boolean {
    this.mob.enemySeen = false
    this.mob.spend(Actor.TICK)
    return true
  }

  public status(): string {
    return Utils.format('This %s is passive', this.mob.name)
  }
}

bindLate('Mob', Mob)
