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
import type { MissileWeapon } from '@/pixeldungeon/items/weapon/missiles/MissileWeapon'
import { ResultDescriptions } from '@/pixeldungeon/ResultDescriptions'
import { idiv, toInt, type Type } from '@/java/lang'
import { Camera } from '@/watabou/noosa/Camera'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Random } from '@/watabou/utils/Random'
import { Flare } from '@/pixeldungeon/effects/Flare'
import { Assets } from '@/pixeldungeon/Assets'
import { Badges } from '@/pixeldungeon/Badges'
import { CheckedCell } from '@/pixeldungeon/effects/CheckedCell'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { AlchemyPot } from '@/pixeldungeon/levels/features/AlchemyPot'
import { Chasm } from '@/pixeldungeon/levels/features/Chasm'
import { Sign } from '@/pixeldungeon/levels/features/Sign'
import { Accuracy } from '@/pixeldungeon/items/rings/RingOfAccuracy'
import { Detection } from '@/pixeldungeon/items/rings/RingOfDetection'
import { Resistance } from '@/pixeldungeon/items/rings/RingOfElements'
import { Evasion } from '@/pixeldungeon/items/rings/RingOfEvasion'
import { Haste } from '@/pixeldungeon/items/rings/RingOfHaste'
import { Shadows } from '@/pixeldungeon/items/rings/RingOfShadows'
import { Thorns } from '@/pixeldungeon/items/rings/RingOfThorns'
import { Level } from '@/pixeldungeon/levels/Level'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { InterlevelScene } from '@/pixeldungeon/scenes/InterlevelScene'
import { WndMessage } from '@/pixeldungeon/windows/WndMessage'
import { Game } from '@/watabou/noosa/Game'
import type { HeroSprite } from '@/pixeldungeon/sprites/HeroSprite'
import { Actor } from '../Actor'
import { Belongings } from './Belongings'
import { bindLate, late, optionalLate } from '@/pixeldungeon/late'
import { Barkskin } from '@/pixeldungeon/actors/buffs/Barkskin'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Bleeding } from '@/pixeldungeon/actors/buffs/Bleeding'
import { Blindness } from '@/pixeldungeon/actors/buffs/Blindness'
import { Charm } from '@/pixeldungeon/actors/buffs/Charm'
import { Cripple } from '@/pixeldungeon/actors/buffs/Cripple'
import { Fury } from '@/pixeldungeon/actors/buffs/Fury'
import { Light } from '@/pixeldungeon/actors/buffs/Light'
import { Vertigo } from '@/pixeldungeon/actors/buffs/Vertigo'
import { Weakness } from '@/pixeldungeon/actors/buffs/Weakness'
import { Burning } from '@/pixeldungeon/actors/buffs/Burning'
import { GasesImmunity } from '@/pixeldungeon/actors/buffs/GasesImmunity'
import { Hunger } from '@/pixeldungeon/actors/buffs/Hunger'
import { Regeneration } from '@/pixeldungeon/actors/buffs/Regeneration'
import { Paralysis } from '@/pixeldungeon/actors/buffs/Paralysis'
import { Poison } from '@/pixeldungeon/actors/buffs/Poison'
import { Roots } from '@/pixeldungeon/actors/buffs/Roots'
import { Ooze } from '@/pixeldungeon/actors/buffs/Ooze'
import { Invisibility } from '@/pixeldungeon/actors/buffs/Invisibility'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { AttackIndicator } from '@/pixeldungeon/ui/AttackIndicator'
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import type { Heap } from '@/pixeldungeon/items/Heap'
import type { Item } from '@/pixeldungeon/items/Item'
import { Char } from '../Char'
import { Mob } from '../mobs/Mob'
import {
  Ascend,
  Attack,
  Buy,
  Cook,
  Descend,
  HeroAction,
  Interact,
  Move,
  OpenChest,
  PickUp,
  Unlock,
} from './HeroAction'
import type { HeroClass } from './HeroClass'
import { type HeroSubClass, HeroSubClasses } from './HeroSubClass'
import type { Bundle } from '@/watabou/utils/Bundle'
import type { Info } from '@/pixeldungeon/GamesInProgress'
import { registerClass } from '@/java/registry'
import { text } from '@/pixeldungeon/content/Strings'

/**
 * The player.
 *
 * The hero is driven by `curAction`: a tap sets it via `handle`, and each turn
 * `act` advances it — one step of a walk, say — until it finishes and the hero
 * becomes `ready` for input again.
 *
 * Name collisions, per PORTING.md: upstream's `ready` field and `ready()` method
 * become `ready` / `becomeReady()`, and the `attackSkill`/`defenseSkill` fields
 * (which shadow Char's methods of the same name) become `attackSkillBase` /
 * `defenseSkillBase`.
 */
export class Hero extends Char {
  public static readonly STARTING_STR = 10

  private static get TXT_LEVEL_UP(): string {
    return text('actors.hero.Hero.TXT_LEVEL_UP')
  }

  private static get TXT_LOCKED_DOOR(): string {
    return text('actors.hero.Hero.TXT_LOCKED_DOOR')
  }

  private static get TXT_LEAVE(): string {
    return text('actors.hero.Hero.TXT_LEAVE')
  }

  private static get TXT_LOCKED_CHEST(): string {
    return text('actors.hero.Hero.TXT_LOCKED_CHEST')
  }

  private static get TXT_NEW_LEVEL(): string {
    return text('actors.hero.Hero.TXT_NEW_LEVEL')
  }

  public static get TXT_YOU_NOW_HAVE(): string {
    return text('actors.hero.Hero.TXT_YOU_NOW_HAVE')
  }

  private static get TXT_NOTICED_SMTH(): string {
    return text('actors.hero.Hero.TXT_NOTICED_SMTH')
  }

  private static get TXT_WAIT(): string {
    return text('actors.hero.Hero.TXT_WAIT')
  }

  private static get TXT_SEARCH(): string {
    return text('actors.hero.Hero.TXT_SEARCH')
  }

  private static get TXT_SOMETHING_ELSE(): string {
    return text('actors.hero.Hero.TXT_SOMETHING_ELSE')
  }

  private static readonly TIME_TO_REST = 1
  private static readonly TIME_TO_SEARCH = 2

  public heroClass: HeroClass = 'ROGUE'
  public subClass: HeroSubClass = 'NONE'

  private attackSkillBase = 10
  private defenseSkillBase = 5

  public readonly belongings: Belongings = new Belongings(this)

  public ready = false

  public curAction: HeroAction | null = null
  public lastAction: HeroAction | null = null

  private enemy: Char | null = null

  private theKey: Item | null = null

  public killerGlyph: unknown = null

  public restoreHealth = false

  public rangedWeapon: MissileWeapon | null = null

  public STR: number

  /**
   * Upstream `STR()`: strength as it counts -- two less while weakened. The
   * field is the hero's own strength, which potions raise and saves keep.
   */
  public getSTR(): number {
    return this.weakened ? this.STR - 2 : this.STR
  }
  public weakened = false

  public awareness: number

  public lvl = 1
  public exp = 0

  private visibleEnemies: Mob[] = []

  constructor() {
    super()
    this.name = 'you'

    this.HP = this.HT = 20
    this.STR = Hero.STARTING_STR
    this.awareness = 0.1
  }

  /** The worn armour's tier, which picks the sprite row. 0 while nothing is worn. */
  public override immunities(): Set<Type> {
    return this.buff(GasesImmunity) === null ? super.immunities() : GasesImmunity.IMMUNITIES
  }

  private static readonly ATTACK = 'attackSkill'
  private static readonly DEFENSE = 'defenseSkill'
  private static readonly STRENGTH = 'STR'
  private static readonly LEVEL = 'lvl'
  private static readonly EXPERIENCE = 'exp'

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)

    // HeroClasses through `late`: HeroClass imports the starting items.
    late.HeroClasses.storeInBundle(this.heroClass, bundle)
    HeroSubClasses.storeInBundle(this.subClass, bundle)

    bundle.put(Hero.ATTACK, this.attackSkillBase)
    bundle.put(Hero.DEFENSE, this.defenseSkillBase)

    bundle.put(Hero.STRENGTH, this.STR)

    bundle.put(Hero.LEVEL, this.lvl)
    bundle.put(Hero.EXPERIENCE, this.exp)

    this.belongings.storeInBundle(bundle)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)

    this.heroClass = late.HeroClasses.restoreInBundle(bundle)
    this.subClass = HeroSubClasses.restoreInBundle(bundle)

    this.attackSkillBase = bundle.getInt(Hero.ATTACK)
    this.defenseSkillBase = bundle.getInt(Hero.DEFENSE)

    this.STR = bundle.getInt(Hero.STRENGTH)
    this.updateAwareness()

    this.lvl = bundle.getInt(Hero.LEVEL)
    this.exp = bundle.getInt(Hero.EXPERIENCE)

    this.belongings.restoreFromBundle(bundle)
  }

  public static preview(info: Info, bundle: Bundle): void {
    info.level = bundle.getInt(Hero.LEVEL)
  }

  public className(): string {
    // HeroClasses through `late`: HeroClass imports the starting items.
    return this.subClass === 'NONE'
      ? late.HeroClasses.title(this.heroClass)
      : (HeroSubClasses.title(this.subClass) as string)
  }

  public tier(): number {
    const armor = this.belongings.armor
    return armor === null ? 0 : armor.tier
  }

  public override speed(): number {
    // Armour heavier than the hero can bear slows him.
    const armor = this.belongings.armor
    const aEnc = armor !== null ? armor.STR - this.getSTR() : 0
    if (aEnc > 0) {
      return super.speed() * Math.pow(1.3, -aEnc)
    }

    const speed = super.speed()
    return (this.sprite as HeroSprite).sprint(this.subClass === 'FREERUNNER' && !this.isStarving())
      ? 1.6 * speed
      : speed
  }

  public override spend(time: number): void {
    let hasteLevel = 0
    for (const buff of this.buffsOf(Haste)) {
      hasteLevel += buff.level
    }
    super.spend(hasteLevel === 0 ? time : time * Math.pow(1.1, -hasteLevel))
  }

  public spendAndNext(time: number): void {
    this.busy()
    this.spend(time)
    this.next()
  }

  public override act(): boolean {
    super.act()

    if (this.paralysed) {
      this.curAction = null

      this.spendAndNext(Actor.TICK)
      return false
    }

    this.checkVisibleMobs()
    AttackIndicator.updateState()

    if (this.curAction === null) {
      if (this.restoreHealth) {
        if (this.isStarving() || this.HP >= this.HT) {
          this.restoreHealth = false
        } else {
          this.spend(Hero.TIME_TO_REST)
          this.next()
          return false
        }
      }

      this.becomeReady()
      return false
    } else {
      this.restoreHealth = false

      this.ready = false

      const action = this.curAction
      if (action instanceof Move) {
        return this.actMove(action)
      } else if (action instanceof Interact) {
        return this.actInteract(action)
      } else if (action instanceof Buy) {
        return this.actBuy(action)
      } else if (action instanceof PickUp) {
        return this.actPickUp(action)
      } else if (action instanceof OpenChest) {
        return this.actOpenChest(action)
      } else if (action instanceof Unlock) {
        return this.actUnlock(action)
      } else if (action instanceof Descend) {
        return this.actDescend(action)
      } else if (action instanceof Ascend) {
        return this.actAscend(action)
      } else if (action instanceof Attack) {
        return this.actAttack(action)
      } else if (action instanceof Cook) {
        return this.actCook(action)
      }
    }

    return false
  }

  public busy(): void {
    this.ready = false
  }

  /** Upstream `ready()`; renamed away from the `ready` field. */
  private becomeReady(): void {
    this.sprite?.idle()
    this.curAction = null
    this.ready = true

    GameScene.ready()
  }

  public interrupt(): void {
    if (this.isAlive() && this.curAction !== null && this.curAction.dst !== this.pos) {
      this.lastAction = this.curAction
    }
    this.curAction = null
  }

  /** Upstream `visibleEnemies()`; renamed, the list itself is the `visibleEnemies` field. */
  public countVisibleEnemies(): number {
    return this.visibleEnemies.length
  }

  public visibleEnemy(index: number): Mob {
    return this.visibleEnemies[index % this.visibleEnemies.length]
  }

  public override add(buff: Buff): void {
    super.add(buff)

    // Upstream's chain, in its order.
    if (this.sprite !== null) {
      if (buff instanceof Burning) {
        GLog.w(text('actors.hero.Hero.add.log1'))
        this.interrupt()
      } else if (buff instanceof Paralysis) {
        GLog.w(text('actors.hero.Hero.add.log2'))
        this.interrupt()
      } else if (buff instanceof Poison) {
        GLog.w(text('actors.hero.Hero.add.log3'))
        this.interrupt()
      } else if (buff instanceof Ooze) {
        GLog.w(text('actors.hero.Hero.add.log4'))
      } else if (buff instanceof Roots) {
        GLog.w(text('actors.hero.Hero.add.log12'))
      } else if (buff instanceof Weakness) {
        GLog.w(text('actors.hero.Hero.add.log5'))
      } else if (buff instanceof Blindness) {
        GLog.w(text('actors.hero.Hero.add.log6'))
      } else if (buff instanceof Fury) {
        GLog.w(text('actors.hero.Hero.add.log7'))
        this.sprite.showStatus(CharSprite.POSITIVE, text('actors.hero.Hero.add.status1'))
      } else if (buff instanceof Charm) {
        GLog.w(text('actors.hero.Hero.add.log8'))
      } else if (buff instanceof Cripple) {
        GLog.w(text('actors.hero.Hero.add.log9'))
      } else if (buff instanceof Bleeding) {
        GLog.w(text('actors.hero.Hero.add.log10'))
      } else if (buff instanceof Vertigo) {
        GLog.w(text('actors.hero.Hero.add.log11'))
        this.interrupt()
      } else if (buff instanceof Light) {
        this.sprite.add('ILLUMINATED')
      }
    }

    BuffIndicator.refreshHero()
  }

  public override remove(buff: Buff): void {
    super.remove(buff)

    BuffIndicator.refreshHero()
  }

  public resume(): void {
    this.curAction = this.lastAction
    this.lastAction = null
    this.act()
  }

  private actMove(action: Move): boolean {
    if (this.getCloser(action.dst)) {
      return true
    } else {
      if (Dungeon.level.map[this.pos] === Terrain.SIGN) {
        Sign.read(this.pos)
      }
      this.becomeReady()

      return false
    }
  }

  private actCook(action: Cook): boolean {
    const dst = action.dst
    if (Dungeon.visible[dst]) {
      this.becomeReady()
      AlchemyPot.operate(this, dst)
      return false
    } else if (this.getCloser(dst)) {
      return true
    } else {
      this.becomeReady()
      return false
    }
  }

  private actOpenChest(action: OpenChest): boolean {
    const dst = action.dst
    if (Level.adjacent(this.pos, dst) || this.pos === dst) {
      const heap = Dungeon.level.heaps.get(dst)
      if (heap !== null && heap.type !== 'HEAP' && heap.type !== 'FOR_SALE') {
        this.theKey = null

        if (heap.type === 'LOCKED_CHEST' || heap.type === 'CRYSTAL_CHEST') {
          this.theKey = this.belongings.getKey(late.GoldenKey, Dungeon.depth)

          if (this.theKey === null) {
            GLog.w(Hero.TXT_LOCKED_CHEST)
            this.becomeReady()
            return false
          }
        }

        switch (heap.type) {
          case 'TOMB':
            Sample.INSTANCE.play(Assets.SND_TOMB)
            Camera.main.shake(1, 0.5)
            break
          case 'SKELETON':
            break
          default:
            Sample.INSTANCE.play(Assets.SND_UNLOCK)
        }

        this.spend(late.Key.TIME_TO_UNLOCK)
        this.sprite?.operate(dst)
      } else {
        this.becomeReady()
      }

      return false
    } else if (this.getCloser(dst)) {
      return true
    } else {
      this.becomeReady()
      return false
    }
  }

  private actUnlock(action: Unlock): boolean {
    const doorCell = action.dst
    if (Level.adjacent(this.pos, doorCell)) {
      this.theKey = null
      const door = Dungeon.level.map[doorCell]

      if (door === Terrain.LOCKED_DOOR) {
        this.theKey = this.belongings.getKey(late.IronKey, Dungeon.depth)
      } else if (door === Terrain.LOCKED_EXIT) {
        this.theKey = this.belongings.getKey(late.SkeletonKey, Dungeon.depth)
      }

      if (this.theKey !== null) {
        this.spend(late.Key.TIME_TO_UNLOCK)
        this.sprite?.operate(doorCell)

        Sample.INSTANCE.play(Assets.SND_UNLOCK)
      } else {
        GLog.w(Hero.TXT_LOCKED_DOOR)
        this.becomeReady()
      }

      return false
    } else if (this.getCloser(doorCell)) {
      return true
    } else {
      this.becomeReady()
      return false
    }
  }

  private actDescend(action: Descend): boolean {
    const stairs = action.dst
    if (this.pos === stairs && this.pos === Dungeon.level.exit) {
      this.curAction = null

      const hunger = this.buff(Hunger)
      if (hunger !== null && !hunger.isStarving()) {
        hunger.satisfy(-Hunger.STARVING / 10)
      }

      InterlevelScene.mode = 'DESCEND'
      Game.switchScene(InterlevelScene)

      return false
    } else if (this.getCloser(stairs)) {
      return true
    } else {
      this.becomeReady()
      return false
    }
  }

  /** Walks up to a ware and, beside it, offers it for sale. */
  private actBuy(action: Buy): boolean {
    const dst = action.dst

    if (this.pos === dst || Level.adjacent(this.pos, dst)) {
      this.becomeReady()

      const heap = Dungeon.level.heaps.get(dst)
      if (heap !== null && heap.type === 'FOR_SALE' && heap.size() === 1) {
        // WndTradeItem comes through `late`: windows reach the hero.
        GameScene.show(new late.WndTradeItem(heap, true))
      }

      return false
    }

    if (this.getCloser(dst)) {
      return true
    }

    this.becomeReady()
    return false
  }

  private actInteract(action: Interact): boolean {
    const npc = action.npc

    if (Level.adjacent(this.pos, npc.pos)) {
      this.becomeReady()
      this.sprite?.turnTo(this.pos, npc.pos)
      ;(npc as unknown as { interact(): void }).interact()
      return false
    }

    if (Level.fieldOfView[npc.pos] && this.getCloser(npc.pos)) {
      return true
    }

    this.becomeReady()
    return false
  }

  private actAscend(action: Ascend): boolean {
    const stairs = action.dst
    if (this.pos === stairs && this.pos === Dungeon.level.entrance) {
      if (Dungeon.depth === 1) {
        // Carrying the amulet out of the dungeon is the other way to win.
        const Amulet = optionalLate('Amulet')
        const carried = Amulet === null ? null : this.belongings.getItem(Amulet)

        if (carried === null) {
          GameScene.show(new WndMessage(Hero.TXT_LEAVE))
          this.becomeReady()
        } else {
          Dungeon.win(ResultDescriptions.WIN)
          Dungeon.deleteGame(this.heroClass, true)
          // Out under the open sky. The scene comes through `late`: it is a
          // scene, and the scenes import Hero.
          Game.switchScene(late.SurfaceScene)
        }
      } else {
        this.curAction = null

        const hunger = this.buff(Hunger)
        if (hunger !== null && !hunger.isStarving()) {
          hunger.satisfy(-Hunger.STARVING / 10)
        }

        InterlevelScene.mode = 'ASCEND'
        Game.switchScene(InterlevelScene)
      }

      return false
    } else if (this.getCloser(stairs)) {
      return true
    } else {
      this.becomeReady()
      return false
    }
  }

  private actAttack(action: Attack): boolean {
    this.enemy = action.target
    const enemy = this.enemy

    if (Level.adjacent(this.pos, enemy.pos) && enemy.isAlive() && !this.isCharmedBy(enemy)) {
      this.spend(this.attackDelay())
      this.sprite?.attack(enemy.pos)

      return false
    } else {
      if (Level.fieldOfView[enemy.pos] && this.getCloser(enemy.pos)) {
        return true
      } else {
        this.becomeReady()
        return false
      }
    }
  }

  private actPickUp(action: PickUp): boolean {
    const dst = action.dst
    if (this.pos === dst) {
      const heap = Dungeon.level.heaps.get(this.pos)
      if (heap !== null) {
        const item = heap.pickUp()
        if (item.doPickUp(this)) {
          // A dewdrop goes unannounced. A known scroll of upgrade or
          // enchantment, or potion of strength or might, is announced in the
          // highlight colour. All come through `late`: the items import Hero.
          if (item instanceof late.Dewdrop) {
            // Do nothing
          } else {
            const important =
              ((item instanceof late.ScrollOfUpgrade || item instanceof late.ScrollOfEnchantment) &&
                item.isKnown()) ||
              ((item instanceof late.PotionOfStrength || item instanceof late.PotionOfMight) &&
                item.isKnown())
            if (important) {
              GLog.p(Hero.TXT_YOU_NOW_HAVE, item.getName())
            } else {
              GLog.i(Hero.TXT_YOU_NOW_HAVE, item.getName())
            }
          }

          if (!heap.isEmpty()) {
            GLog.i(Hero.TXT_SOMETHING_ELSE)
          }
          this.curAction = null
        } else {
          Dungeon.level.drop(item, this.pos).sprite?.drop()
          this.becomeReady()
        }
      } else {
        this.becomeReady()
      }

      return false
    } else if (this.getCloser(dst)) {
      return true
    } else {
      this.becomeReady()
      return false
    }
  }

  public attackDelay(): number {
    // A missile in flight counts, rather than the weapon in hand.
    const wep = this.rangedWeapon ?? this.belongings.weapon
    return wep !== null ? wep.speedFactor(this) : 1
  }

  /** A missile weapon's attack: an ordinary one, made with the missile in hand. */
  public shoot(enemy: Char, wep: MissileWeapon): boolean {
    this.rangedWeapon = wep
    const result = this.attack(enemy)
    this.rangedWeapon = null

    return result
  }

  public override attackSkill(target: Char): number {
    let bonus = 0
    for (const buff of this.buffsOf(Accuracy)) {
      bonus += buff.level
    }
    let accuracy = bonus === 0 ? 1 : Math.pow(1.4, bonus)

    // A missile thrown at point-blank range is half as likely to land.
    if (this.rangedWeapon !== null && Level.distance(this.pos, target.pos) === 1) {
      accuracy *= 0.5
    }

    const wep = this.rangedWeapon ?? this.belongings.weapon
    return wep !== null
      ? toInt(this.attackSkillBase * accuracy * wep.acuracyFactor(this))
      : toInt(this.attackSkillBase * accuracy)
  }

  /** Upstream also doubles this for an unencumbered Freerunner rogue. */
  public override defenseSkill(_enemy: Char): number {
    let bonus = 0
    for (const buff of this.buffsOf(Evasion)) {
      bonus += buff.level
    }
    let evasion = bonus === 0 ? 1 : Math.pow(1.2, bonus)
    if (this.paralysed) {
      evasion /= 2
    }

    const armor = this.belongings.armor
    const aEnc = armor !== null ? armor.STR - this.getSTR() : 0

    if (aEnc > 0) {
      return toInt((this.defenseSkillBase * evasion) / Math.pow(1.5, aEnc))
    }

    // Only a rogue turns spare strength over his armour into evasion -- and
    // a freerunner on the move, not starving, dodges twice as well.
    if (late.HeroClasses.has(this, 'evasive')) {
      if (this.curAction !== null && this.subClass === 'FREERUNNER' && !this.isStarving()) {
        evasion *= 2
      }
      return toInt((this.defenseSkillBase - aEnc) * evasion)
    }
    return toInt(this.defenseSkillBase * evasion)
  }

  /** Hurt, he stops resting; and a berserker brought low enough is furious. */
  public override damage(dmg: number, src: unknown): void {
    this.restoreHealth = false
    super.damage(dmg, src)

    if (this.subClass === 'BERSERKER' && 0 < this.HP && this.HP <= this.HT * late.Fury.LEVEL) {
      Buff.affect(this, late.Fury)
    }
  }

  /**
   * Bare fists: upstream rolls the equipped weapon's damage, adds RingOfForce
   * and multiplies by Fury.
   */
  public override damageRoll(): number {
    const wep = this.rangedWeapon ?? this.belongings.weapon
    // Upstream rolls only when strong enough to: at 10 or less it is 1, with
    // no roll spent.
    const dmg =
      wep !== null ? wep.damageRoll(this) : this.getSTR() > 10 ? Random.IntRange(1, this.getSTR() - 9) : 1
    // A berserker's fury: half as much again, truncated as Java's (int) cast.
    return this.buff(late.Fury) !== null ? toInt(dmg * 1.5) : dmg
  }

  public override attackProc(enemy: Char, damage: number): number {
    const wep = this.rangedWeapon ?? this.belongings.weapon
    if (wep !== null) {
      wep.proc(this, enemy, damage)

      switch (this.subClass) {
        case 'GLADIATOR':
          if (wep instanceof late.MeleeWeapon) {
            damage += Buff.affect(this, late.Combo)?.hit(enemy, damage) ?? 0
          }
          break
        case 'BATTLEMAGE':
          // A full wand wears; otherwise each hit charges it. Its charges add
          // to the blow.
          if (wep instanceof late.Wand) {
            if (wep.curCharges >= wep.maxCharges) {
              wep.use()
            } else if (damage > 0) {
              wep.curCharges++
              wep.updateQuickslot()

              late.ScrollOfRecharging.charge(this)
            }
            damage += wep.curCharges
          }
        // Upstream has no break here: a battlemage falls through to the
        // sniper's mark, so his thrown weapons mark their targets too.
        // falls through
        case 'SNIPER':
          if (this.rangedWeapon !== null) {
            const mark = Buff.prolong(this, late.SnipersMark, this.attackDelay() * 1.1)
            if (mark !== null) {
              mark.object = enemy.id()
            }
          }
          break
        default:
      }
    }

    return damage
  }

  public override defenseProc(enemy: Char, damage: number): number {
    const thorns = this.buff(Thorns)
    if (thorns !== null) {
      const dmg = Random.IntRange(0, damage)
      if (dmg > 0) {
        enemy.damage(dmg, thorns)
      }
    }

    // Earthroot's herbal armour soaks what it can before the worn armour sees
    // it. It comes through `late`: the plants sit above Hero in the graph.
    const EarthrootArmor = optionalLate('EarthrootArmor')
    const herbal = EarthrootArmor === null ? null : this.buff(EarthrootArmor)
    if (herbal !== null) {
      damage = herbal.absorb(damage)
    }

    const armor = this.belongings.armor
    if (armor !== null) {
      damage = armor.proc(enemy, this, damage)
    }

    return damage
  }

  /** Upstream takes the worn armour's DR plus Barkskin. */
  public override dr(): number {
    const armor = this.belongings.armor
    let dr = armor !== null ? Math.max(armor.DR(), 0) : 0
    const barkskin = this.buff(Barkskin)
    if (barkskin !== null) {
      dr += barkskin.level()
    }
    return dr
  }

  /** Interrupts whatever the hero was doing when a new enemy comes into view. */
  private checkVisibleMobs(): void {
    const visible: Mob[] = []

    let newMob = false

    for (const m of Dungeon.level.mobs) {
      if (Level.fieldOfView[m.pos] && m.hostile) {
        visible.push(m)
        if (!this.visibleEnemies.includes(m)) {
          newMob = true
        }
      }
    }

    if (newMob) {
      this.interrupt()
      this.restoreHealth = false
    }

    this.visibleEnemies = visible
  }

  public earnExp(exp: number): void {
    this.exp += exp

    let levelUp = false
    while (this.exp >= this.maxExp()) {
      this.exp -= this.maxExp()
      this.lvl++

      this.HT += 5
      this.HP += 5
      this.attackSkillBase++
      this.defenseSkillBase++

      if (this.lvl < 10) {
        this.updateAwareness()
      }

      levelUp = true
    }

    if (levelUp) {
      GLog.p(Hero.TXT_NEW_LEVEL, this.lvl)
      this.sprite?.showStatus(CharSprite.POSITIVE, Hero.TXT_LEVEL_UP)
      Sample.INSTANCE.play(Assets.SND_LEVELUP)

      Badges.validateLevelReached()
    }

    if (this.subClass === 'WARLOCK') {
      const value = Math.min(this.HT - this.HP, 1 + idiv(Dungeon.depth - 1, 5))
      if (value > 0) {
        this.HP += value
        this.sprite?.emitter()?.burst(Speck.factory(Speck.HEALING), 1)
      }

      ;(this.buff(Hunger) as Hunger).satisfy(10)
    }
  }

  public maxExp(): number {
    return 5 + this.lvl * 5
  }

  /** How likely the hero is to spot secrets; it improves up to level 10. */
  updateAwareness(): void {
    this.awareness =
      1 - Math.pow(late.HeroClasses.has(this, 'keenEyed') ? 0.85 : 0.9, (1 + Math.min(this.lvl, 9)) * 0.5)
  }

  /** Takes one step toward `target`, through explored cells only. */
  private getCloser(target: number): boolean {
    if (this.rooted) {
      Camera.main.shake(1, 1)
      return false
    }

    let step = -1

    if (Level.adjacent(this.pos, target)) {
      if (Actor.findChar(target) === null) {
        if (Level.pit[target] && !this.flying && !Chasm.jumpConfirmed) {
          Chasm.heroJump(this)
          this.interrupt()
          return false
        }
        if (Level.passable[target] || Level.avoid[target]) {
          step = target
        }
      }
    } else {
      const len = Level.LENGTH
      const p = Level.passable
      const v = Dungeon.level.visited
      const m = Dungeon.level.mapped
      const passable = new Array<boolean>(len)
      for (let i = 0; i < len; i++) {
        passable[i] = p[i] && (v[i] || m[i])
      }

      step = Dungeon.findPath(this, this.pos, target, passable, Level.fieldOfView)
    }

    if (step !== -1) {
      const oldPos = this.pos
      this.move(step)
      this.sprite?.move(oldPos, this.pos)
      this.spend(1 / this.speed())

      return true
    } else {
      return false
    }
  }

  /** Turns a tapped cell into an action. Returns whether the turn was used. */
  public handle(cell: number): boolean {
    if (cell === -1) {
      return false
    }

    let ch: Char | null
    let heap: Heap | null

    if (Dungeon.level.map[cell] === Terrain.ALCHEMY && cell !== this.pos) {
      this.curAction = new Cook(cell)
    } else if (Level.fieldOfView[cell] && (ch = Actor.findChar(cell)) instanceof Mob) {
      // An NPC is spoken to; anything else is attacked. NPC comes through
      // `late`: the npcs are Mobs, and Mob sits beside this class.
      this.curAction = ch instanceof late.NPC ? new Interact(ch) : new Attack(ch)
    } else if (
      Level.fieldOfView[cell] &&
      (heap = Dungeon.level.heaps.get(cell)) !== null &&
      heap.type !== 'HIDDEN'
    ) {
      switch (heap.type) {
        case 'HEAP':
          this.curAction = new PickUp(cell)
          break
        case 'FOR_SALE':
          this.curAction =
            heap.size() === 1 && (heap.peek() as Item).price() > 0 ? new Buy(cell) : new PickUp(cell)
          break
        default:
          this.curAction = new OpenChest(cell)
      }
    } else if (
      Dungeon.level.map[cell] === Terrain.LOCKED_DOOR ||
      Dungeon.level.map[cell] === Terrain.LOCKED_EXIT
    ) {
      this.curAction = new Unlock(cell)
    } else if (cell === Dungeon.level.exit) {
      this.curAction = new Descend(cell)
    } else if (cell === Dungeon.level.entrance) {
      this.curAction = new Ascend(cell)
    } else {
      this.curAction = new Move(cell)
      this.lastAction = null
    }

    return this.act()
  }

  public override move(step: number): void {
    super.move(step)

    if (!this.flying) {
      if (Level.water[this.pos]) {
        Sample.INSTANCE.play(Assets.SND_WATER, 1, 1, Random.FloatRange(0.8, 1.25))
      } else {
        Sample.INSTANCE.play(Assets.SND_STEP)
      }
      Dungeon.level.press(this.pos, this)
    }
  }

  public override onMotionComplete(): void {
    Dungeon.observe()
    this.search(false)

    super.onMotionComplete()
  }

  public override onAttackComplete(): void {
    AttackIndicator.target(this.enemy)

    Invisibility.dispel()

    if (this.enemy !== null) {
      this.attack(this.enemy)
    }
    this.curAction = null

    super.onAttackComplete()
  }

  public override onOperateComplete(): void {
    if (this.curAction instanceof Unlock) {
      if (this.theKey !== null) {
        this.theKey.detach(this.belongings.backpack)
        this.theKey = null
      }

      const doorCell = this.curAction.dst
      const door = Dungeon.level.map[doorCell]

      Level.set(doorCell, door === Terrain.LOCKED_DOOR ? Terrain.DOOR : Terrain.UNLOCKED_EXIT)
      GameScene.updateMapCell(doorCell)
    } else if (this.curAction instanceof OpenChest) {
      if (this.theKey !== null) {
        this.theKey.detach(this.belongings.backpack)
        this.theKey = null
      }

      const heap = Dungeon.level.heaps.get(this.curAction.dst) as Heap
      if (heap.type === 'SKELETON') {
        Sample.INSTANCE.play(Assets.SND_BONES)
      }
      heap.open(this)
    }
    this.curAction = null

    super.onOperateComplete()
  }

  public isStarving(): boolean {
    return (this.buff(Hunger) as Hunger).isStarving()
  }

  /** Back from the dead at full health, with nothing but what he wore. */
  public resurrect(resetLevel: number): void {
    this.HP = this.HT
    Dungeon.gold = 0
    this.exp = 0

    this.belongings.resurrect(resetLevel)

    this.live()
  }

  /** Upstream calls this from Dungeon.init, and again when a saved hero is restored. */
  public live(): void {
    Buff.affect(this, Regeneration)
    Buff.affect(this, Hunger)
  }

  public rest(tillHealthy: boolean): void {
    this.spendAndNext(Hero.TIME_TO_REST)
    if (!tillHealthy) {
      this.sprite?.showStatus(CharSprite.DEFAULT, Hero.TXT_WAIT)
    }
    this.restoreHealth = tillHealthy
  }

  /**
   * Looks for secret doors and traps around the hero — every step, by chance, or
   * on purpose from the toolbar, which also opens hidden heaps.
   */
  public override stealth(): number {
    let stealth = super.stealth()
    for (const buff of this.buffsOf(Shadows)) {
      stealth += buff.level
    }
    return stealth
  }

  public override resistances(): Set<Type> {
    const r = this.buff(Resistance)
    return r === null ? super.resistances() : r.resistances()
  }

  public search(intentional: boolean): boolean {
    let smthFound = false

    // The best ring widens the radius; every degraded one narrows it.
    let positive = 0
    let negative = 0
    for (const buff of this.buffsOf(Detection)) {
      const bonus = buff.level
      if (bonus > positive) {
        positive = bonus
      } else if (bonus < 0) {
        negative += bonus
      }
    }
    let distance = 1 + positive + negative

    let level = intentional ? 2 * this.awareness - this.awareness * this.awareness : this.awareness
    if (distance <= 0) {
      level /= 2 - distance
      distance = 1
    }

    const cx = this.pos % Level.WIDTH
    const cy = idiv(this.pos, Level.WIDTH)
    let ax = cx - distance
    if (ax < 0) {
      ax = 0
    }
    let bx = cx + distance
    if (bx >= Level.WIDTH) {
      bx = Level.WIDTH - 1
    }
    let ay = cy - distance
    if (ay < 0) {
      ay = 0
    }
    let by = cy + distance
    if (by >= Level.HEIGHT) {
      by = Level.HEIGHT - 1
    }

    for (let y = ay; y <= by; y++) {
      for (let x = ax, p = ax + y * Level.WIDTH; x <= bx; x++, p++) {
        if (Dungeon.visible[p]) {
          if (intentional) {
            GameScene.effect(new CheckedCell(p))
          }

          if (Level.secret[p] && (intentional || Random.Float() < level)) {
            const oldValue = Dungeon.level.map[p]

            GameScene.discoverTile(p, oldValue)

            Level.set(p, Terrain.discover(oldValue))

            GameScene.updateMapCell(p)

            late.ScrollOfMagicMapping.discover(p)

            smthFound = true
          }

          if (intentional) {
            const heap = Dungeon.level.heaps.get(p)
            if (heap !== null && heap.type === 'HIDDEN') {
              heap.open(this)
              smthFound = true
            }
          }
        }
      }
    }

    if (intentional) {
      this.sprite?.showStatus(CharSprite.DEFAULT, Hero.TXT_SEARCH)
      this.sprite?.operate(this.pos)
      if (smthFound) {
        this.spendAndNext(Random.Float() < level ? Hero.TIME_TO_SEARCH : Hero.TIME_TO_SEARCH * 2)
      } else {
        this.spendAndNext(Hero.TIME_TO_SEARCH)
      }
    }

    if (smthFound) {
      GLog.w(Hero.TXT_NOTICED_SMTH)
      Sample.INSTANCE.play(Assets.SND_SECRET)
      this.interrupt()
    }

    return smthFound
  }

  public override next(): void {
    super.next()
  }

  /**
   * Death, in three answers.
   *
   * A full dew vial drinks itself and the hero lives -- that is why this runs
   * before anything is settled. Failing that, an ankh in the pack turns death
   * into WndResurrect's offer. Failing that too, the run is over.
   */
  public override die(cause: unknown): void {
    this.curAction = null

    // The vial comes through `late`: it extends Item, which sits on this
    // class's own import path.
    const DewVial = optionalLate('DewVial')
    DewVial?.autoDrink(this)
    if (this.isAlive()) {
      // The sprite is null in a headless run; the flare is pure decoration.
      if (this.sprite !== null) {
        new Flare(8, 32).flareColor(0xffff66, true).show(this.sprite, 2)
      }
      return
    }

    Actor.fixTime()
    super.die(cause)

    const Ankh = optionalLate('Ankh')
    const ankh = Ankh === null ? null : this.belongings.getItem(Ankh)
    if (ankh === null) {
      Hero.reallyDie(cause)
    } else {
      // The save goes now, before the offer: taking it reloads this depth, and
      // turning it down writes the run to the rankings instead.
      Dungeon.deleteGame(this.heroClass, false)
      // Built inside the guard, like the banners: a Window reaches for the
      // chrome texture as it is constructed, and a headless run has none.
      // With no scene there is nobody to answer, and the run simply stays open.
      if (GameScene.scene !== null) {
        GameScene.show(new late.WndResurrect(ankh, cause))
      }
    }
  }

  /**
   * The end of a run, past any saving of it.
   *
   * The map is revealed, bones are left for the next hero, the pack is
   * identified and scattered around the corpse, and the save is deleted.
   */
  public static reallyDie(cause: unknown): void {
    const length = Level.LENGTH
    const map = Dungeon.level.map
    const visited = Dungeon.level.visited
    const discoverable = Level.discoverable

    for (let i = 0; i < length; i++) {
      const terr = map[i]

      if (discoverable[i]) {
        visited[i] = true
        if ((Terrain.flags[terr] & Terrain.SECRET) !== 0) {
          Level.set(i, Terrain.discover(terr))
          GameScene.updateMapCell(i)
        }
      }
    }

    // Bones comes through `late`: it reaches Gold and Ring, both below Item.
    late.Bones.leave()

    Dungeon.observe()

    const hero = Dungeon.hero as Hero
    hero.belongings.identify()

    const pos = hero.pos

    const passable: number[] = []
    for (const ofs of Level.NEIGHBOURS8) {
      const cell = pos + ofs
      if ((Level.passable[cell] || Level.avoid[cell]) && Dungeon.level.heaps.get(cell) === null) {
        passable.push(cell)
      }
    }
    Random.shuffle(passable)

    const items = [...hero.belongings.backpack.items]
    for (const cell of passable) {
      if (items.length === 0) {
        break
      }

      const item = Random.element(items) as Item
      Dungeon.level.drop(item, cell).sprite?.drop(pos)
      items.splice(items.indexOf(item), 1)
    }

    GameScene.gameOver()

    if (isDoom(cause)) {
      cause.onDeath()
    }

    Dungeon.deleteGame(hero.heroClass, true)
  }
}

/**
 * Upstream `Hero.Doom`: something that killed the hero and wants to say so.
 *
 * Java asks `cause instanceof Hero.Doom`; TypeScript interfaces leave nothing
 * behind at runtime, so the check is structural.
 */
export interface Doom {
  onDeath(): void
}

export function isDoom(cause: unknown): cause is Doom {
  return typeof (cause as Doom | null)?.onDeath === 'function'
}

registerClass('com.watabou.pixeldungeon.actors.hero.Hero', Hero)

// Dungeon reaches Hero through `late`; see late.ts.
bindLate('Hero', Hero)
