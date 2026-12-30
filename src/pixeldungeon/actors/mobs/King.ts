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

import { registerClass } from '@/java/registry'
import { idiv, INT_MAX } from '@/java/lang'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Random } from '@/watabou/utils/Random'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Assets } from '@/pixeldungeon/Assets'
import { Badges } from '@/pixeldungeon/Badges'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Statistics } from '@/pixeldungeon/Statistics'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { ToxicGas } from '@/pixeldungeon/actors/blobs/ToxicGas'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Paralysis } from '@/pixeldungeon/actors/buffs/Paralysis'
import { Flare } from '@/pixeldungeon/effects/Flare'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { ArmorKit } from '@/pixeldungeon/items/ArmorKit'
import { SkeletonKey } from '@/pixeldungeon/items/keys/SkeletonKey'
import { Level } from '@/pixeldungeon/levels/Level'
import { late } from '@/pixeldungeon/late'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { Char } from '../Char'
import { Mob } from './Mob'
import { text } from '@/pixeldungeon/content/Strings'

const MAX_ARMY_SIZE = 5

/**
 * The city's boss. He fights from one of two pedestals, and from there calls
 * up his dead court -- the worse he is hurt, the larger the army he can hold.
 *
 * `CityBossLevel` comes through `late`: the Bestiary reaches this class, and
 * that level reaches the Bestiary back through CityLevel's own graph.
 */
export class King extends Mob {
  constructor() {
    super()
    this.useDef('King')
    // A boss fought again on a revisited floor is his own corpse.
    this.name = Dungeon.depth === Statistics.deepestFloor ? 'King of Dwarves' : 'undead King of Dwarves'

    Undead.count = 0
  }

  private nextPedestal = true

  private static readonly PEDESTAL = 'pedestal'

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(King.PEDESTAL, this.nextPedestal)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    this.nextPedestal = bundle.getBoolean(King.PEDESTAL)
  }

  public override defenseVerb(): string {
    return text('actors.mobs.King.defenseVerb')
  }

  /** While he can still summon, he makes for the pedestal rather than the hero. */
  public override getCloser(target: number): boolean {
    return this.canTryToSummon()
      ? super.getCloser(late.CityBossLevel.pedestal(this.nextPedestal))
      : super.getCloser(target)
  }

  public override canAttack(enemy: Char): boolean {
    return this.canTryToSummon()
      ? this.pos === late.CityBossLevel.pedestal(this.nextPedestal)
      : Level.adjacent(this.pos, enemy.pos)
  }

  private canTryToSummon(): boolean {
    if (Undead.count >= this.maxArmySize()) {
      return false
    }
    // Only if the pedestal is free, or he is already standing on it.
    const ch = Actor.findChar(late.CityBossLevel.pedestal(this.nextPedestal))
    return ch === this || ch === null
  }

  public override attack(enemy: Char): boolean {
    if (this.canTryToSummon() && this.pos === late.CityBossLevel.pedestal(this.nextPedestal)) {
      this.summon()
      return true
    }

    // Standing on the pedestal he wants denies it to him; he switches.
    if (Actor.findChar(late.CityBossLevel.pedestal(this.nextPedestal)) === enemy) {
      this.nextPedestal = !this.nextPedestal
    }
    return super.attack(enemy)
  }

  public override die(cause: unknown): void {
    GameScene.bossSlain()
    Dungeon.level.drop(new ArmorKit(), this.pos).sprite?.drop()
    Dungeon.level.drop(new SkeletonKey(), this.pos).sprite?.drop()
    super.die(cause)

    Badges.validateBossSlain()

    const title = late.HeroClasses.title(Dungeon.hero?.heroClass ?? 'WARRIOR')
    this.yell(`You cannot kill me, ${title}... I am... immortal...`)
  }

  /** One, plus one more for each fifth of his health already gone. */
  private maxArmySize(): number {
    return 1 + idiv(MAX_ARMY_SIZE * (this.HT - this.HP), this.HT)
  }

  private summon(): void {
    this.nextPedestal = !this.nextPedestal

    this.sprite?.centerEmitter()?.start(Speck.factory(Speck.SCREAM), 0.4, 2)
    Sample.INSTANCE.play(Assets.SND_CHALLENGE)

    // The dead rise on the nearest free cells, walking outward from him.
    const passable = [...Level.passable]
    for (const actor of Actor.allActors()) {
      if (actor instanceof Char) {
        passable[actor.pos] = false
      }
    }

    const undeadsToSummon = this.maxArmySize() - Undead.count

    PathFinder.buildDistanceMap(this.pos, passable, undeadsToSummon)
    PathFinder.distance[this.pos] = INT_MAX

    let dist = 1
    for (let i = 0; i < undeadsToSummon; i++) {
      let placed = false
      do {
        for (let j = 0; j < Level.LENGTH; j++) {
          if (PathFinder.distance[j] === dist) {
            const undead = new Undead()
            undead.pos = j
            GameScene.addMob(undead)
            late.WandOfBlink.appear(undead, j)
            if (undead.sprite !== null) {
              new Flare(3, 32).flareColor(0x000000, false).show(undead.sprite, 2)
            }
            PathFinder.distance[j] = INT_MAX
            placed = true
            break
          }
        }
        if (!placed) {
          dist++
        }
      } while (!placed && dist < undeadsToSummon)
    }

    this.yell('Arise, slaves!')
  }

  public override notice(): void {
    super.notice()
    this.yell('How dare you!')
  }
}

/**
 * One of the King's risen court. Upstream this is a *static* nested class, so
 * it registers as `King$Undead`.
 *
 * The count is static too, and is what caps the army: it rises and falls as
 * they are added to and removed from the actor list.
 */
export class Undead extends Mob {
  public static count = 0

  constructor() {
    super()
    this.useDef('King.Undead')
  }

  protected override onAdd(): void {
    Undead.count++
    super.onAdd()
  }

  protected override onRemove(): void {
    Undead.count--
    super.onRemove()
  }

  public override attackProc(enemy: Char, damage: number): number {
    if (Random.Int(MAX_ARMY_SIZE) === 0) {
      Buff.prolong(enemy, Paralysis, 1)
    }
    return damage
  }

  public override damage(dmg: number, src: unknown): void {
    super.damage(dmg, src)

    // The gas that kills them is spent doing it.
    if (src instanceof ToxicGas) {
      src.clear(this.pos)
    }
  }

  public override die(cause: unknown): void {
    super.die(cause)

    if (Dungeon.visible[this.pos]) {
      Sample.INSTANCE.play(Assets.SND_BONES)
    }
  }

  public override defenseVerb(): string {
    return text('actors.mobs.King.Undead.defenseVerb')
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.King', King)
registerClass('com.watabou.pixeldungeon.actors.mobs.King$Undead', Undead)
