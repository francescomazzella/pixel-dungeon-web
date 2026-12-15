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

import { Badges } from '@/pixeldungeon/Badges'
import type { Type } from '@/java/lang'
import { skipped } from '@/java/notPorted'
import { registerClass } from '@/java/registry'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Statistics } from '@/pixeldungeon/Statistics'
import { ToxicGas } from '@/pixeldungeon/actors/blobs/ToxicGas'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Ooze } from '@/pixeldungeon/actors/buffs/Ooze'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { late } from '@/pixeldungeon/late'
import { Level } from '@/pixeldungeon/levels/Level'
import type { SewerBossLevel } from '@/pixeldungeon/levels/SewerBossLevel'
import { Ballistica } from '@/pixeldungeon/mechanics/Ballistica'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { GooSprite } from '@/pixeldungeon/sprites/GooSprite'
import { GLog } from '@/pixeldungeon/utils/GLog'
import type { Char } from '../Char'
import { Mob } from './Mob'
import { SkeletonKey } from '@/pixeldungeon/items/keys/SkeletonKey'

/**
 * The Sewers' boss: slow to hit, until it pumps itself up and leaps.
 *
 * PARTIAL PORT: its loot (a Lloyd's beacon) needs that item; it does not yet resist the Death enchantment, which is not
 * ported either.
 */
export class Goo extends Mob {
  private static readonly PUMP_UP_DELAY = 2

  private pumpedUp = false
  private jumped = false

  constructor() {
    super()

    this.name = Dungeon.depth === Statistics.deepestFloor ? 'Goo' : 'spawn of Goo'

    this.HP = this.HT = 80
    this.EXP = 10
    this.defenseSkillBase = 12
    this.spriteClass = GooSprite

    skipped('Goo loot (needs LloydsBeacon)')
    this.lootChance = 0.333
  }

  public override damageRoll(): number {
    if (this.pumpedUp) {
      return Random.NormalIntRange(5, 30)
    } else {
      return Random.NormalIntRange(2, 12)
    }
  }

  public override attackSkill(_target: Char): number {
    return this.pumpedUp && !this.jumped ? 30 : 15
  }

  public override dr(): number {
    return 2
  }

  protected override act(): boolean {
    if (Level.water[this.pos] && this.HP < this.HT) {
      this.sprite?.emitter()?.burst(Speck.factory(Speck.HEALING), 1)
      this.HP++
    }

    return super.act()
  }

  public override canAttack(enemy: Char): boolean {
    return this.pumpedUp ? this.distance(enemy) <= 2 : super.canAttack(enemy)
  }

  public override attackProc(enemy: Char, damage: number): number {
    if (Random.Int(3) === 0) {
      Buff.affect(enemy, Ooze)
      enemy.sprite?.burst(0x000000, 5)
    }

    return damage
  }

  public override doAttack(enemy: Char): boolean {
    if (this.pumpedUp) {
      if (Level.adjacent(this.pos, enemy.pos)) {
        // Pumped up attack WITHOUT accuracy penalty
        this.jumped = false
        return super.doAttack(enemy)
      } else {
        // Pumped up attack WITH accuracy penalty
        this.jumped = true
        if (Ballistica.cast(this.pos, enemy.pos, false, true) === enemy.pos) {
          const dest = Ballistica.trace[Ballistica.distance - 2]

          const afterJump = {
            call: (): void => {
              this.move(dest)
              Dungeon.level.mobPress(this)
              super.doAttack(enemy)
            },
          }

          if ((Dungeon.visible[this.pos] || Dungeon.visible[dest]) && this.sprite !== null) {
            this.sprite.jump(this.pos, dest, afterJump)
            return false
          } else {
            afterJump.call()
            return true
          }
        } else {
          this.sprite?.idle()
          this.pumpedUp = false
          return true
        }
      }
    } else if (Random.Int(3) > 0) {
      // Normal attack
      return super.doAttack(enemy)
    } else {
      // Pumping up
      this.pumpedUp = true
      this.spend(Goo.PUMP_UP_DELAY)

      ;(this.sprite as GooSprite | null)?.pumpUp()

      if (Dungeon.visible[this.pos]) {
        this.sprite?.showStatus(CharSprite.NEGATIVE, '!!!')
        GLog.n('Goo is pumping itself up!')
      }

      return true
    }
  }

  public override attack(enemy: Char): boolean {
    const result = super.attack(enemy)
    this.pumpedUp = false
    return result
  }

  public override getCloser(target: number): boolean {
    this.pumpedUp = false
    return super.getCloser(target)
  }

  public override move(step: number): void {
    ;(Dungeon.level as SewerBossLevel).seal()
    super.move(step)
  }

  public override die(cause: unknown): void {
    super.die(cause)

    ;(Dungeon.level as SewerBossLevel).unseal()

    GameScene.bossSlain()
    Dungeon.level.drop(new SkeletonKey(), this.pos).sprite?.drop()

    Badges.validateBossSlain()

    this.yell('glurp... glurp...')
  }

  public override notice(): void {
    super.notice()
    this.yell('GLURP-GLURP!')
  }

  public override description(): string {
    return (
      "Little known about The Goo. It's quite possible that it is not even a creature, but rather a " +
      'conglomerate of substances from the sewers that gained rudiments of free will.'
    )
  }

  private static resistanceSet: Set<Type> | null = null

  /**
   * Upstream builds this in a static block; built on first use here, since
   * ScrollOfPsionicBlast comes through `late` (Bestiary imports every mob).
   * Upstream also lists the Death enchantment, which is not ported.
   */
  public override resistances(): Set<Type> {
    if (Goo.resistanceSet === null) {
      skipped('Goo.resistances Death (needs the enchantments)')
      Goo.resistanceSet = new Set<Type>([ToxicGas, late.ScrollOfPsionicBlast])
    }
    return Goo.resistanceSet
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Goo', Goo)
