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

import { skipped } from '@/java/notPorted'
import { registerClass } from '@/java/registry'
import type { Type } from '@/java/lang'
import { Camera } from '@/watabou/noosa/Camera'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Random } from '@/watabou/utils/Random'
import { Assets } from '@/pixeldungeon/Assets'
import { Badges } from '@/pixeldungeon/Badges'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Statistics } from '@/pixeldungeon/Statistics'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Blob } from '@/pixeldungeon/actors/blobs/Blob'
import { ToxicGas } from '@/pixeldungeon/actors/blobs/ToxicGas'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Paralysis } from '@/pixeldungeon/actors/buffs/Paralysis'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { ElmoParticle } from '@/pixeldungeon/effects/particles/ElmoParticle'
import { SkeletonKey } from '@/pixeldungeon/items/keys/SkeletonKey'
import { RingOfThorns } from '@/pixeldungeon/items/rings/RingOfThorns'
import { Level } from '@/pixeldungeon/levels/Level'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { late } from '@/pixeldungeon/late'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { DM300Sprite } from '@/pixeldungeon/sprites/DM300Sprite'
import { GLog } from '@/pixeldungeon/utils/GLog'
import type { Char } from '../Char'
import { Mob } from './Mob'

/**
 * The caves' boss: a mining machine still running centuries after its makers
 * stopped. It leaks toxic gas as it goes, repairs itself on the dead traps
 * strewn around its chamber, and brings the ceiling down as it walks.
 */
export class DM300 extends Mob {
  constructor() {
    super()

    // A boss fought again on a revisited floor is a later model.
    this.name = Dungeon.depth === Statistics.deepestFloor ? 'DM-300' : 'DM-350'
    this.spriteClass = DM300Sprite

    this.HP = this.HT = 200
    this.EXP = 30
    this.defenseSkillBase = 18

    this.loot = new RingOfThorns().random()
    this.lootChance = 0.333
  }

  public override damageRoll(): number {
    return Random.NormalIntRange(18, 24)
  }

  public override attackSkill(_target: Char): number {
    return 28
  }

  public override dr(): number {
    return 10
  }

  public override act(): boolean {
    // It is venting the whole time, not only when it attacks.
    GameScene.addBlob(Blob.seed(this.pos, 30, ToxicGas))
    return super.act()
  }

  public override move(step: number): void {
    super.move(step)

    // The dead traps in its chamber are spare parts.
    if (Dungeon.level.map[step] === Terrain.INACTIVE_TRAP && this.HP < this.HT) {
      this.HP += Random.IntRange(1, this.HT - this.HP)
      this.sprite?.emitter()?.burst(ElmoParticle.FACTORY, 5)
      if (Dungeon.visible[step] && Dungeon.hero?.isAlive() === true) {
        GLog.n('DM-300 repairs itself!')
      }
    }

    // Its weight shakes rubble out of the ceiling onto one nearby cell.
    const cells = [
      step - 1,
      step + 1,
      step - Level.WIDTH,
      step + Level.WIDTH,
      step - 1 - Level.WIDTH,
      step - 1 + Level.WIDTH,
      step + 1 - Level.WIDTH,
      step + 1 + Level.WIDTH,
    ]
    const cell = cells[Random.Int(cells.length)]

    if (Dungeon.visible[cell]) {
      CellEmitter.get(cell)?.start(Speck.factory(Speck.ROCK), 0.07, 10)
      Camera.main?.shake(3, 0.7)
      Sample.INSTANCE.play(Assets.SND_ROCKS)

      if (Level.water[cell]) {
        GameScene.ripple(cell)
      } else if (Dungeon.level.map[cell] === Terrain.EMPTY) {
        Level.set(cell, Terrain.EMPTY_DECO)
        GameScene.updateMapCell(cell)
      }
    }

    const ch = Actor.findChar(cell)
    if (ch !== null && ch !== this) {
      Buff.prolong(ch, Paralysis, 2)
    }
  }

  public override die(cause: unknown): void {
    super.die(cause)

    GameScene.bossSlain()
    Dungeon.level.drop(new SkeletonKey(), this.pos).sprite?.drop()

    Badges.validateBossSlain()

    this.yell('Mission failed. Shutting down.')
  }

  public override description(): string {
    return (
      'This machine was created by the Dwarves several centuries ago. Later, Dwarves started to replace machines with ' +
      'golems, elementals and even demons. Eventually it led their civilization to the decline. The DM-300 and similar ' +
      'machines were typically used for construction and mining, and in some cases, for city defense.'
    )
  }

  private static resistanceSet: Set<Type> | null = null

  public override resistances(): Set<Type> {
    if (DM300.resistanceSet === null) {
      // Upstream also lists the Death enchantment, which is not ported.
      skipped('DM300.resistances Death enchantment (needs the enchantments)')
      DM300.resistanceSet = new Set<Type>([late.ScrollOfPsionicBlast])
    }
    return DM300.resistanceSet
  }

  private static immunitySet: Set<Type> | null = null

  /** It makes the gas; it is not troubled by it. */
  public override immunities(): Set<Type> {
    if (DM300.immunitySet === null) {
      DM300.immunitySet = new Set<Type>([ToxicGas])
    }
    return DM300.immunitySet
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.DM300', DM300)
