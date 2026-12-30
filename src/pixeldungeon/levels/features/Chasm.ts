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
import { text } from '@/pixeldungeon/content/Strings'

const TXT_CHASM = (): string => text('levels.features.Chasm.TXT_CHASM')
const TXT_YES = (): string => text('levels.features.Chasm.TXT_YES')
const TXT_NO = (): string => text('levels.features.Chasm.TXT_NO')
const TXT_JUMP = (): string => text('levels.features.Chasm.TXT_JUMP')

/** Jumping into a chasm, on purpose or not, and landing on the floor below. */
export class Chasm {
  private constructor() {}

  public static jumpConfirmed = false

  /**
   * Asks before the hero steps into a chasm; a yes lets the step through.
   * GameScene and WndOptions come through `late`, like InterlevelScene below.
   */
  public static heroJump(hero: Hero): void {
    late.GameScene.show(
      new (class extends late.WndOptions {
        protected override onSelect(index: number): void {
          if (index === 0) {
            Chasm.jumpConfirmed = true
            hero.resume()
          }
        }
      })(TXT_CHASM(), TXT_JUMP(), TXT_YES(), TXT_NO()),
    )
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
        GLog.n(text('levels.features.Chasm.heroLand.log1'))
      },
    })
  }

  /** A mob that walks into a chasm spins away and is gone. */
  public static mobFall(mob: Mob): void {
    mob.destroy()
    ;(mob.sprite as MobSprite | null)?.fall()
  }
}
