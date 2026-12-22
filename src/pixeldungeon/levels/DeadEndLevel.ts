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
import { idiv } from '@/java/lang'
import { Random } from '@/watabou/utils/Random'
import { Assets } from '@/pixeldungeon/Assets'
import { bindLate } from '@/pixeldungeon/late'
import { Level } from './Level'
import { Terrain } from './Terrain'

const SIZE = 5

/**
 * Below the last floor: a tiny moated room with the stairs up and a sign, for a
 * hero who somehow goes deeper than depth 26.
 */
export class DeadEndLevel extends Level {
  constructor() {
    super()
    this.color1 = 0x534f3e
    this.color2 = 0xb9d661
  }

  public override tilesTex(): string {
    return Assets.TILES_CAVES
  }

  public override waterTex(): string {
    return Assets.WATER_HALLS
  }

  protected override build(): boolean {
    this.map.fill(Terrain.WALL)

    for (let i = 2; i < SIZE; i++) {
      for (let j = 2; j < SIZE; j++) {
        this.map[i * Level.WIDTH + j] = Terrain.EMPTY
      }
    }

    for (let i = 1; i <= SIZE; i++) {
      this.map[Level.WIDTH + i] =
        this.map[Level.WIDTH * SIZE + i] =
        this.map[Level.WIDTH * i + 1] =
        this.map[Level.WIDTH * i + SIZE] =
          Terrain.WATER
    }

    this.entrance = SIZE * Level.WIDTH + idiv(SIZE, 2) + 1
    this.map[this.entrance] = Terrain.ENTRANCE

    this.exit = -1

    this.map[(idiv(SIZE, 2) + 1) * (Level.WIDTH + 1)] = Terrain.SIGN

    return true
  }

  protected override decorate(): void {
    for (let i = 0; i < Level.LENGTH; i++) {
      if (this.map[i] === Terrain.EMPTY && Random.Int(10) === 0) {
        this.map[i] = Terrain.EMPTY_DECO
      } else if (this.map[i] === Terrain.WALL && Random.Int(8) === 0) {
        this.map[i] = Terrain.WALL_DECO
      }
    }
  }

  protected override createMobs(): void {}

  protected override createItems(): void {}

  public override randomRespawnCell(): number {
    return -1
  }
}

registerClass('com.watabou.pixeldungeon.levels.DeadEndLevel', DeadEndLevel)
bindLate('DeadEndLevel', DeadEndLevel)
