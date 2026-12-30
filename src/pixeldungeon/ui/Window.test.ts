/*
 * Pixel Dungeon Web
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

import { afterEach, describe, expect, it } from 'vitest'
import { Game } from '@/watabou/noosa/Game'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { Window } from './Window'

const saved = { w: Game.width, h: Game.height, z: PixelScene.defaultZoom }
afterEach(() => {
  Game.width = saved.w
  Game.height = saved.h
  PixelScene.defaultZoom = saved.z
})

describe('a window on a short screen', () => {
  it("keeps the game's zoom while it fits, and shrinks to a whole zoom that fits when not", () => {
    // A phone held upright: 161 by 229 at zoom 7.
    Game.width = 161 * 7
    Game.height = 229 * 7
    PixelScene.defaultZoom = 7
    expect(Window.fittingZoom(134, 73)).toBe(7)
    expect(Window.fittingZoom(161, 229)).toBe(7)
    // The title's settings, taller than the screen: 1603 / 320 is 5 and a bit.
    expect(Window.fittingZoom(120, 320)).toBe(5)
    // Too wide, too.
    expect(Window.fittingZoom(400, 100)).toBe(2)
    // Never below 1, never above the game's.
    expect(Window.fittingZoom(5000, 5000)).toBe(1)
    PixelScene.defaultZoom = 2
    expect(Window.fittingZoom(10, 10)).toBe(2)
  })
})
