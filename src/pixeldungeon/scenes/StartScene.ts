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

import type { HeroClass } from '@/pixeldungeon/actors/hero/HeroClass'

/**
 * PARTIAL PORT — only `curClass`, the class chosen for the run. The scene
 * itself (the class picker, its buttons and the challenge toggle) is not
 * ported; until it is, `main.ts` sets the class and starts or continues the run.
 */
export class StartScene {
  private constructor() {}

  public static curClass: HeroClass | null = null
}
