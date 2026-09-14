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
import { notPorted, skipped } from '@/java/notPorted'
import type { MobSprite } from '@/pixeldungeon/sprites/MobSprite'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { Mob } from '@/pixeldungeon/actors/mobs/Mob'

/**
 * PARTIAL PORT — vertical slice. Only the confirmation flag the hero's pathing
 * reads is ported; jumping and falling need InterlevelScene.
 */
export class Chasm {
  private constructor() {}

  public static jumpConfirmed = false

  public static heroJump(hero: Hero): void {
    notPorted('Chasm.heroJump (confirmation window)')
  }

  public static heroFall(pos: number): void {
    notPorted('Chasm.heroFall (needs InterlevelScene)')
  }

  /** A mob that walks into a chasm spins away and is gone. */
  public static mobFall(mob: Mob): void {
    skipped('Chasm.mobFall damage and Wound effect')
    mob.destroy()
    ;(mob.sprite as MobSprite | null)?.fall()
  }
}
