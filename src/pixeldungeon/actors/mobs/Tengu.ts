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

import { late } from '@/pixeldungeon/late'
import { registerClass } from '@/java/registry'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Random } from '@/watabou/utils/Random'
import { Assets } from '@/pixeldungeon/Assets'
import { Badges } from '@/pixeldungeon/Badges'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Statistics } from '@/pixeldungeon/Statistics'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { SkeletonKey } from '@/pixeldungeon/items/keys/SkeletonKey'
import { ScrollOfMagicMapping } from '@/pixeldungeon/items/scrolls/ScrollOfMagicMapping'
import { Level } from '@/pixeldungeon/levels/Level'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { Ballistica } from '@/pixeldungeon/mechanics/Ballistica'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { TenguSprite } from '@/pixeldungeon/sprites/TenguSprite'
import { Actor } from '../Actor'
import type { Char } from '../Char'
import { Mob } from './Mob'

const JUMP_DELAY = 5

/**
 * The prison's warden, and the second boss.
 *
 * He never closes in: he blinks around the room, sowing poison traps where he
 * lands, and throws shuriken from wherever he lands next.
 */
export class Tengu extends Mob {
  constructor() {
    super()

    // A boss fought again on a revisited floor is only a memory of itself.
    this.name = Dungeon.depth === Statistics.deepestFloor ? 'Tengu' : 'memory of Tengu'
    this.spriteClass = TenguSprite

    this.HP = this.HT = 120
    this.EXP = 20
    this.defenseSkillBase = 20
  }

  private timeToJump = JUMP_DELAY

  public override damageRoll(): number {
    return Random.NormalIntRange(8, 15)
  }

  public override attackSkill(_target: Char): number {
    return 20
  }

  public override dr(): number {
    return 5
  }

  public override die(cause: unknown): void {
    // The tome drops unless this class has mastered its craft before -- or
    // the hero already has a way, when it is a Tome of Remastery.
    const hero = Dungeon.hero
    if (hero !== null) {
      const mastery = late.HeroClasses.masteryBadge(hero.heroClass)
      if (!Badges.isUnlocked(mastery) || hero.subClass !== 'NONE') {
        Dungeon.level.drop(new late.TomeOfMastery(), this.pos).sprite?.drop()
      }
    }

    GameScene.bossSlain()
    Dungeon.level.drop(new SkeletonKey(), this.pos).sprite?.drop()
    super.die(cause)

    Badges.validateBossSlain()

    this.yell('Free at last...')
  }

  /** Seeing the hero is reason to blink, not to walk. */
  public override getCloser(target: number): boolean {
    if (Level.fieldOfView[target]) {
      this.jump()
      return true
    }
    return super.getCloser(target)
  }

  public override canAttack(enemy: Char): boolean {
    return Ballistica.cast(this.pos, enemy.pos, false, true) === enemy.pos
  }

  public override doAttack(enemy: Char): boolean {
    this.timeToJump--
    if (this.timeToJump <= 0 && Level.adjacent(this.pos, enemy.pos)) {
      this.jump()
      return true
    }
    return super.doAttack(enemy)
  }

  private jump(): void {
    this.timeToJump = JUMP_DELAY

    // Four of the room's dead traps are armed with poison on every blink.
    for (let i = 0; i < 4; i++) {
      let trapPos: number
      do {
        trapPos = Random.Int(Level.LENGTH)
      } while (!Level.fieldOfView[trapPos] || !Level.passable[trapPos])

      if (Dungeon.level.map[trapPos] === Terrain.INACTIVE_TRAP) {
        Level.set(trapPos, Terrain.POISON_TRAP)
        GameScene.updateMapCell(trapPos)
        ScrollOfMagicMapping.discover(trapPos)
      }
    }

    let newPos: number
    do {
      newPos = Random.Int(Level.LENGTH)
    } while (
      !Level.fieldOfView[newPos] ||
      !Level.passable[newPos] ||
      (this.enemy !== null && Level.adjacent(newPos, this.enemy.pos)) ||
      Actor.findChar(newPos) !== null
    )

    this.sprite?.move(this.pos, newPos)
    this.move(newPos)

    if (Dungeon.visible[newPos]) {
      CellEmitter.get(newPos)?.burst(Speck.factory(Speck.WOOL), 6)
      Sample.INSTANCE.play(Assets.SND_PUFF)
    }

    this.spend(1 / this.speed())
  }

  public override description(): string {
    return (
      'Tengu are members of the ancient assassins clan, which is also called Tengu. ' +
      'These assassins are noted for extensive use of shuriken and traps.'
    )
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Tengu', Tengu)
