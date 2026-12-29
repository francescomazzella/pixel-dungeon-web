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
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { ResultDescriptions } from '@/pixeldungeon/ResultDescriptions'
import { Statistics } from '@/pixeldungeon/Statistics'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Blob } from '@/pixeldungeon/actors/blobs/Blob'
import { Fire } from '@/pixeldungeon/actors/blobs/Fire'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Ooze } from '@/pixeldungeon/actors/buffs/Ooze'
import { Pushing } from '@/pixeldungeon/effects/Pushing'
import { ShadowParticle } from '@/pixeldungeon/effects/particles/ShadowParticle'
import { SkeletonKey } from '@/pixeldungeon/items/keys/SkeletonKey'
import { Level } from '@/pixeldungeon/levels/Level'
import { Ballistica } from '@/pixeldungeon/mechanics/Ballistica'
import { bindLate } from '@/pixeldungeon/late'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Char } from '../Char'
import { Mob } from './Mob'

const TXT_DESC =
  'Yog-Dzewa is an Old God, a powerful entity from the realms of chaos. A century ago, the ancient dwarves ' +
  'barely won the war against its army of demons, but were unable to kill the god itself. Instead, they then ' +
  'imprisoned it in the halls below their city, believing it to be too weak to rise ever again.'

/** Upstream's `Char.TXT_KILL`, which is protected there. */
const TXT_KILL = '%s killed you...'

/**
 * The last boss. It never moves and never strikes: it sits passive while its
 * two fists fight for it, halving the damage it takes for each one still
 * standing, and budding a larva every time it is hit.
 */
export class Yog extends Mob {
  private static fistsCount = 0

  constructor() {
    super()
    this.useDef('Yog')
    this.name = Dungeon.depth === Statistics.deepestFloor ? 'Yog-Dzewa' : 'echo of Yog-Dzewa'
  }

  public spawnFists(): void {
    const fist1 = new RottingFist()
    const fist2 = new BurningFist()

    do {
      fist1.pos = this.pos + Level.NEIGHBOURS8[Random.Int(8)]
      fist2.pos = this.pos + Level.NEIGHBOURS8[Random.Int(8)]
    } while (!Level.passable[fist1.pos] || !Level.passable[fist2.pos] || fist1.pos === fist2.pos)

    GameScene.addMob(fist1)
    GameScene.addMob(fist2)
  }

  public override damage(dmg: number, src: unknown): void {
    if (Yog.fistsCount > 0) {
      // Hurting it calls the fists home, and they shield it besides: the
      // damage is halved once per fist still alive.
      for (const mob of Dungeon.level.mobs) {
        if (mob instanceof BurningFist || mob instanceof RottingFist) {
          mob.beckon(this.pos)
        }
      }
      dmg >>= Yog.fistsCount
    }

    super.damage(dmg, src)
  }

  public override defenseProc(enemy: Char, damage: number): number {
    // Every blow buds a larva onto a free neighbouring cell.
    const spawnPoints: number[] = []
    for (const ofs of Level.NEIGHBOURS8) {
      const p = this.pos + ofs
      if (Actor.findChar(p) === null && (Level.passable[p] || Level.avoid[p])) {
        spawnPoints.push(p)
      }
    }

    if (spawnPoints.length > 0) {
      const larva = new Larva()
      larva.pos = Random.element(spawnPoints) as number
      GameScene.addMob(larva)
      Actor.addDelayed(new Pushing(larva, this.pos, larva.pos), -1)
    }

    return super.defenseProc(enemy, damage)
  }

  /** It cannot be called: it is already exactly where it means to be. */
  public override beckon(_cell: number): void {}

  public override die(cause: unknown): void {
    // The fists die with it. Iterated over a copy, since dying removes them.
    for (const mob of [...Dungeon.level.mobs]) {
      if (mob instanceof BurningFist || mob instanceof RottingFist) {
        mob.die(cause)
      }
    }

    GameScene.bossSlain()
    Dungeon.level.drop(new SkeletonKey(), this.pos).sprite?.drop()
    super.die(cause)

    this.yell('...')
  }

  public override notice(): void {
    super.notice()
    this.yell('Hope is an illusion...')
  }

  public override description(): string {
    return TXT_DESC
  }
}

const REGENERATION = 4

/** The near fist: it wades, heals in water, and oozes whatever it touches. */
export class RottingFist extends Mob {
  constructor() {
    super()
    this.useDef('Yog.RottingFist')
    ;(Yog as unknown as { fistsCount: number }).fistsCount++
  }

  public override die(cause: unknown): void {
    super.die(cause)
    ;(Yog as unknown as { fistsCount: number }).fistsCount--
  }

  public override attackProc(enemy: Char, damage: number): number {
    if (Random.Int(3) === 0) {
      Buff.affect(enemy, Ooze)
      enemy.sprite?.burst(0xff000000, 5)
    }
    return damage
  }

  public override act(): boolean {
    if (Level.water[this.pos] && this.HP < this.HT) {
      this.sprite?.emitter()?.burst(ShadowParticle.UP, 2)
      this.HP += REGENERATION
    }
    return super.act()
  }

  public override description(): string {
    return TXT_DESC
  }
}

/** The far fist: it strikes down a line and leaves fire wherever it stands. */
export class BurningFist extends Mob {
  constructor() {
    super()
    this.useDef('Yog.BurningFist')
    ;(Yog as unknown as { fistsCount: number }).fistsCount++
  }

  public override die(cause: unknown): void {
    super.die(cause)
    ;(Yog as unknown as { fistsCount: number }).fistsCount--
  }

  public override canAttack(enemy: Char): boolean {
    return Ballistica.cast(this.pos, enemy.pos, false, true) === enemy.pos
  }

  public override attack(enemy: Char): boolean {
    if (Level.adjacent(this.pos, enemy.pos)) {
      return super.attack(enemy)
    }

    this.spend(this.attackDelay())

    if (!Char.hit(this, enemy, true)) {
      enemy.sprite?.showStatus(CharSprite.NEUTRAL, enemy.defenseVerb())
      return false
    }

    const dmg = this.damageRoll()
    enemy.damage(dmg, this)

    if (enemy.sprite !== null && this.sprite !== null) {
      enemy.sprite.bloodBurstA(this.sprite.center(), dmg)
      enemy.sprite.flash()
    }

    if (!enemy.isAlive() && enemy === Dungeon.hero) {
      Dungeon.fail(Utils.format(ResultDescriptions.BOSS, this.name, Dungeon.depth))
      GLog.n(TXT_KILL, this.name)
    }

    return true
  }

  public override act(): boolean {
    // It burns the ground it stands on, and everything around it.
    for (const ofs of Level.NEIGHBOURS9) {
      GameScene.addBlob(Blob.seed(this.pos + ofs, 2, Fire))
    }
    return super.act()
  }

  public override description(): string {
    return TXT_DESC
  }
}

/** Budded off the god each time it is struck. */
export class Larva extends Mob {
  constructor() {
    super()
    this.useDef('Yog.Larva')
    this.name = "god's larva"
  }

  public override description(): string {
    return TXT_DESC
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Yog', Yog)
registerClass('com.watabou.pixeldungeon.actors.mobs.Yog$RottingFist', RottingFist)
registerClass('com.watabou.pixeldungeon.actors.mobs.Yog$BurningFist', BurningFist)
registerClass('com.watabou.pixeldungeon.actors.mobs.Yog$Larva', Larva)

// RingOfElements reaches BurningFist through `late`; see late.ts.
bindLate('BurningFist', BurningFist)
