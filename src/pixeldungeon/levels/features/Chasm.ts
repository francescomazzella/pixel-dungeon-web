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
import { Badges } from '@/pixeldungeon/Badges'
import { notPorted, skipped } from '@/java/notPorted'
import { idiv } from '@/java/lang'
import { Camera } from '@/watabou/noosa/Camera'
import { Game } from '@/watabou/noosa/Game'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Random } from '@/watabou/utils/Random'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { ResultDescriptions } from '@/pixeldungeon/ResultDescriptions'
import type { RegularLevel } from '@/pixeldungeon/levels/RegularLevel'
import { late } from '@/pixeldungeon/late'
import type { MobSprite } from '@/pixeldungeon/sprites/MobSprite'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { Mob } from '@/pixeldungeon/actors/mobs/Mob'

/**
 * PARTIAL PORT — vertical slice. Falling is ported; jumping in on purpose
 * needs its confirmation window.
 */
export class Chasm {
  private constructor() {}

  public static jumpConfirmed = false

  public static heroJump(hero: Hero): void {
    notPorted('Chasm.heroJump (confirmation window)')
  }

  public static heroFall(pos: number): void {
    Chasm.jumpConfirmed = false

    Sample.INSTANCE.play(Assets.SND_FALLING)

    const hero = Dungeon.hero as Hero
    if (hero.isAlive()) {
      hero.interrupt()
      // The scene comes through `late`: Level imports Chasm, and the scene
      // reaches the buffs, which are Actors, which Level sits upstream of.
      const InterlevelScene = late.InterlevelScene
      InterlevelScene.mode = 'FALL'
      // Upstream asks `level instanceof RegularLevel`; every ported level is one.
      const room = (Dungeon.level as RegularLevel).room(pos)
      InterlevelScene.fallIntoPit = room !== null && room.type === 'WEAK_FLOOR'
      Game.switchScene(InterlevelScene)
    } else if (hero.sprite !== null) {
      hero.sprite.visible = false
    }
  }

  public static heroLand(): void {
    const hero = Dungeon.hero as Hero

    hero.sprite?.burst(hero.sprite.blood(), 10)
    Camera.main.shake(4, 0.2)

    // Both come through `late`: a level feature importing a Buff pulls the
    // whole actor graph in while Level is still loading.
    late.Buff.prolong(hero, late.Cripple, late.Cripple.DURATION)
    hero.damage(Random.IntRange(idiv(hero.HT, 3), idiv(hero.HT, 2)), {
      onDeath(): void {
        Badges.validateDeathFromFalling()

        Dungeon.fail(Utils.format(ResultDescriptions.FALL, Dungeon.depth))
        GLog.n('You fell to death...')
      },
    })
  }

  /** A mob that walks into a chasm spins away and is gone. */
  public static mobFall(mob: Mob): void {
    mob.destroy()
    ;(mob.sprite as MobSprite | null)?.fall()
  }
}
