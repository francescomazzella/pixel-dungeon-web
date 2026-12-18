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

import { idiv, type Type } from '@/java/lang'
import { skipped } from '@/java/notPorted'
import { registerClass } from '@/java/registry'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Random } from '@/watabou/utils/Random'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { ResultDescriptions } from '@/pixeldungeon/ResultDescriptions'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { late } from '@/pixeldungeon/late'
import { Level } from '@/pixeldungeon/levels/Level'
import { SkeletonSprite } from '@/pixeldungeon/sprites/SkeletonSprite'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import type { Char } from '../Char'
import { Mob } from './Mob'

/** Animated bones that burst when destroyed, hitting everything around. */
export class Skeleton extends Mob {
  private static readonly TXT_HERO_KILLED = 'You were killed by the explosion of bones...'

  constructor() {
    super()

    this.name = 'skeleton'
    this.spriteClass = SkeletonSprite

    this.HP = this.HT = 25
    this.defenseSkillBase = 9

    this.EXP = 5
    this.maxLvl = 10
  }

  public override damageRoll(): number {
    return Random.NormalIntRange(3, 8)
  }

  public override die(cause: unknown): void {
    super.die(cause)

    let heroKilled = false
    for (let i = 0; i < Level.NEIGHBOURS8.length; i++) {
      const ch = Actor.findChar(this.pos + Level.NEIGHBOURS8[i])
      if (ch !== null && ch.isAlive()) {
        const damage = Math.max(0, this.damageRoll() - Random.IntRange(0, idiv(ch.dr(), 2)))
        ch.damage(damage, this)
        if (ch === (Dungeon.hero as Char | null) && !ch.isAlive()) {
          heroKilled = true
        }
      }
    }

    if (Dungeon.visible[this.pos]) {
      Sample.INSTANCE.play(Assets.SND_BONES)
    }

    if (heroKilled) {
      Dungeon.fail(Utils.format(ResultDescriptions.MOB, Utils.indefinite(this.name), Dungeon.depth))
      GLog.n(Skeleton.TXT_HERO_KILLED)
    }
  }

  protected override dropLoot(): void {
    if (Random.Int(5) === 0) {
      // Generator through `late`: Bestiary imports every mob, and Generator
      // imports the hero.
      let loot = late.Generator.random('WEAPON')
      for (let i = 0; i < 2; i++) {
        const l = late.Generator.random('WEAPON')
        if (l.getLevel() < loot.getLevel()) {
          loot = l
        }
      }
      Dungeon.level.drop(loot, this.pos).sprite?.drop()
    }
  }

  public override attackSkill(_target: Char): number {
    return 12
  }

  public override dr(): number {
    return 5
  }

  public override defenseVerb(): string {
    return 'blocked'
  }

  public override description(): string {
    return (
      'Skeletons are composed of corpses bones from unlucky adventurers and inhabitants of the dungeon, ' +
      'animated by emanations of evil magic from the depths below. After they have been ' +
      'damaged enough, they disintegrate in an explosion of bones.'
    )
  }

  // Lazy, not a static initialiser: the enchantments are bound through
  // `late` and their modules have not loaded when this one is evaluated.
  private static immunitySet: Set<Type> | null = null

  /** Upstream lists the Death enchantment, which is not ported. */
  public override immunities(): Set<Type> {
    if (Skeleton.immunitySet === null) {
      Skeleton.immunitySet = new Set<Type>([late.Death])
    }
    return Skeleton.immunitySet
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Skeleton', Skeleton)
