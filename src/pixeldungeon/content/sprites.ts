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

import type { SpriteDef } from './types'

/**
 * Every mob sprite's frames, as upstream 1.9.1's sprite classes cut them:
 * the texture, the grid, and each animation by its field. What a sprite does
 * besides stays in its class. Held to the code it replaced by
 * `sprites.snapshot.test.ts`.
 */
export const SPRITES: Readonly<Record<string, SpriteDef>> = {
  'sprites.AcidicSprite': {
    texture: 'scorpio.png',
    frame: [18, 17],
    anims: {
      idleAnim: { fps: 12, loop: true, frames: [14, 14, 14, 14, 14, 14, 14, 14, 15, 16, 15, 16, 15, 16] },
      runAnim: { fps: 4, loop: true, frames: [19, 20] },
      attackAnim: { fps: 15, frames: [14, 17, 18] },
      dieAnim: { fps: 12, frames: [14, 21, 22, 23, 24] },
    },
  },
  'sprites.AlbinoSprite': {
    texture: 'rat.png',
    frame: [16, 15],
    anims: {
      idleAnim: { fps: 2, loop: true, frames: [16, 16, 16, 17] },
      runAnim: { fps: 10, loop: true, frames: [22, 23, 24, 25, 26] },
      attackAnim: { fps: 15, frames: [18, 19, 20, 21] },
      dieAnim: { fps: 10, frames: [27, 28, 29, 30] },
    },
  },
  'sprites.BanditSprite': {
    texture: 'thief.png',
    frame: [12, 13],
    anims: {
      idleAnim: { fps: 1, loop: true, frames: [21, 21, 21, 22, 21, 21, 21, 21, 22] },
      runAnim: { fps: 15, loop: true, frames: [21, 21, 23, 24, 24, 25] },
      dieAnim: { fps: 10, frames: [25, 27, 28, 29, 30] },
      attackAnim: { fps: 12, frames: [31, 32, 33] },
    },
  },
  'sprites.BatSprite': {
    texture: 'bat.png',
    frame: [15, 15],
    anims: {
      // A bat is never still: idle and run are the same wingbeat, run just faster.
      idleAnim: { fps: 8, loop: true, frames: [0, 1] },
      runAnim: { fps: 12, loop: true, frames: [0, 1] },
      attackAnim: { fps: 12, frames: [2, 3, 0, 1] },
      dieAnim: { fps: 12, frames: [4, 5, 6] },
    },
  },
  'sprites.BeeSprite': {
    texture: 'bee.png',
    frame: [16, 16],
    anims: {
      idleAnim: { fps: 12, loop: true, frames: [0, 1, 1, 0, 2, 2] },
      runAnim: { fps: 15, loop: true, frames: [0, 1, 1, 0, 2, 2] },
      attackAnim: { fps: 20, frames: [3, 4, 5, 6] },
      dieAnim: { fps: 20, frames: [7, 8, 9, 10] },
    },
  },
  'sprites.BlacksmithSprite': {
    texture: 'blacksmith.png',
    frame: [13, 16],
    anims: {
      idleAnim: { fps: 15, loop: true, frames: [0, 0, 0, 0, 0, 0, 0, 1, 2, 2, 2, 3] },
      runAnim: { fps: 20, loop: true, frames: [0] },
      dieAnim: { fps: 20, frames: [0] },
    },
  },
  'sprites.BruteSprite': {
    texture: 'brute.png',
    frame: [12, 16],
    anims: {
      idleAnim: { fps: 2, loop: true, frames: [0, 0, 0, 1, 0, 0, 1, 1] },
      runAnim: { fps: 12, loop: true, frames: [4, 5, 6, 7] },
      attackAnim: { fps: 12, frames: [2, 3, 0] },
      dieAnim: { fps: 12, frames: [8, 9, 10] },
    },
  },
  'sprites.BurningFistSprite': {
    texture: 'burning_fist.png',
    frame: [24, 17],
    anims: {
      idleAnim: { fps: 2, loop: true, frames: [0, 0, 1] },
      runAnim: { fps: 3, loop: true, frames: [0, 1] },
      attackAnim: { fps: 8, frames: [0, 5, 6] },
      dieAnim: { fps: 10, frames: [0, 2, 3, 4] },
    },
  },
  'sprites.CrabSprite': {
    texture: 'crab.png',
    frame: [16],
    anims: {
      idleAnim: { fps: 5, loop: true, frames: [0, 1, 0, 2] },
      runAnim: { fps: 15, loop: true, frames: [3, 4, 5, 6] },
      attackAnim: { fps: 12, frames: [7, 8, 9] },
      dieAnim: { fps: 12, frames: [10, 11, 12, 13] },
    },
  },
  'sprites.DM300Sprite': {
    texture: 'dm300.png',
    frame: [22, 20],
    anims: {
      idleAnim: { fps: 10, loop: true, frames: [0, 1] },
      runAnim: { fps: 10, loop: true, frames: [2, 3] },
      attackAnim: { fps: 15, frames: [4, 5, 6] },
      // It dies by flickering half a dozen times before it finally goes.
      dieAnim: { fps: 20, frames: [0, 7, 0, 7, 0, 7, 0, 7, 0, 7, 0, 7, 8] },
    },
  },
  'sprites.ElementalSprite': {
    texture: 'elemental.png',
    frame: [12, 14],
    anims: {
      idleAnim: { fps: 10, loop: true, frames: [0, 1, 2] },
      runAnim: { fps: 12, loop: true, frames: [0, 1, 3] },
      attackAnim: { fps: 15, frames: [4, 5, 6] },
      dieAnim: { fps: 15, frames: [7, 8, 9, 10, 11, 12, 13, 12] },
    },
  },
  'sprites.EyeSprite': {
    texture: 'eye.png',
    frame: [16, 18],
    anims: {
      idleAnim: { fps: 8, loop: true, frames: [0, 1, 2] },
      runAnim: { fps: 12, loop: true, frames: [5, 6] },
      attackAnim: { fps: 8, frames: [4, 3] },
      dieAnim: { fps: 8, frames: [7, 8, 9] },
    },
  },
  'sprites.GhostSprite': {
    texture: 'ghost.png',
    frame: [14, 15],
    anims: {
      idleAnim: { fps: 5, loop: true, frames: [0, 1] },
      runAnim: { fps: 10, loop: true, frames: [0, 1] },
      dieAnim: { fps: 20, frames: [0] },
    },
  },
  'sprites.GnollSprite': {
    texture: 'gnoll.png',
    frame: [12, 15],
    anims: {
      idleAnim: { fps: 2, loop: true, frames: [0, 0, 0, 1, 0, 0, 1, 1] },
      runAnim: { fps: 12, loop: true, frames: [4, 5, 6, 7] },
      attackAnim: { fps: 12, frames: [2, 3, 0] },
      dieAnim: { fps: 12, frames: [8, 9, 10] },
    },
  },
  'sprites.GolemSprite': {
    texture: 'golem.png',
    frame: [16, 16],
    anims: {
      idleAnim: { fps: 4, loop: true, frames: [0, 1] },
      runAnim: { fps: 12, loop: true, frames: [2, 3, 4, 5] },
      attackAnim: { fps: 10, frames: [6, 7, 8] },
      dieAnim: { fps: 15, frames: [9, 10, 11, 12, 13] },
    },
  },
  'sprites.GooSprite': {
    texture: 'goo.png',
    frame: [20, 14],
    anims: {
      idleAnim: { fps: 10, loop: true, frames: [0, 1] },
      runAnim: { fps: 10, loop: true, frames: [0, 1] },
      pumpAnim: { fps: 20, loop: true, frames: [0, 1] },
      jumpAnim: { fps: 1, loop: true, frames: [6] },
      attackAnim: { fps: 10, frames: [5, 0, 6] },
      dieAnim: { fps: 10, frames: [2, 3, 4] },
    },
  },
  'sprites.ImpSprite': {
    texture: 'demon.png',
    frame: [12, 14],
    anims: {
      idleAnim: {
        fps: 10,
        loop: true,
        frames: [
          0, 1, 2, 3, 0, 1, 2, 3, 0, 0, 0, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 3, 0,
          0, 0, 4, 4, 4, 4, 4, 4, 4, 4, 0, 0, 0, 4, 4, 4, 4, 4, 4, 4, 4,
        ],
      },
      runAnim: { fps: 20, loop: true, frames: [0] },
      dieAnim: { fps: 10, frames: [0, 3, 2, 1, 0, 3, 2, 1, 0] },
    },
  },
  'sprites.KingSprite': {
    texture: 'king.png',
    frame: [16, 16],
    anims: {
      idleAnim: { fps: 12, loop: true, frames: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2] },
      runAnim: { fps: 15, loop: true, frames: [3, 4, 5, 6, 7, 8] },
      attackAnim: { fps: 15, frames: [9, 10, 11] },
      dieAnim: { fps: 8, frames: [12, 13, 14, 15] },
    },
  },
  'sprites.LarvaSprite': {
    texture: 'larva.png',
    frame: [12, 8],
    anims: {
      idleAnim: { fps: 5, loop: true, frames: [4, 4, 4, 4, 4, 5, 5] },
      runAnim: { fps: 12, loop: true, frames: [0, 1, 2, 3] },
      attackAnim: { fps: 15, frames: [6, 5, 7] },
      dieAnim: { fps: 10, frames: [8] },
    },
  },
  'sprites.MimicSprite': {
    texture: 'mimic.png',
    frame: [16, 16],
    anims: {
      idleAnim: { fps: 5, loop: true, frames: [0, 0, 0, 1, 1] },
      runAnim: { fps: 10, loop: true, frames: [0, 1, 2, 3, 3, 2, 1] },
      attackAnim: { fps: 10, frames: [0, 4, 5, 6] },
      dieAnim: { fps: 5, frames: [7, 8, 9] },
    },
  },
  'sprites.MonkSprite': {
    texture: 'monk.png',
    frame: [15, 14],
    anims: {
      idleAnim: { fps: 6, loop: true, frames: [1, 0, 1, 2] },
      runAnim: { fps: 15, loop: true, frames: [11, 12, 13, 14, 15, 16] },
      attackAnim: { fps: 12, frames: [3, 4, 3, 4] },
      kickAnim: { fps: 10, frames: [5, 6, 5] },
      dieAnim: { fps: 15, frames: [1, 7, 8, 8, 9, 10] },
    },
  },
  'sprites.PiranhaSprite': {
    texture: 'piranha.png',
    frame: [12, 16],
    anims: {
      idleAnim: { fps: 8, loop: true, frames: [0, 1, 2, 1] },
      runAnim: { fps: 20, loop: true, frames: [0, 1, 2, 1] },
      attackAnim: { fps: 20, frames: [3, 4, 5, 6, 7, 8, 9, 10, 11] },
      dieAnim: { fps: 4, frames: [12, 13, 14] },
    },
  },
  'sprites.RatKingSprite': {
    texture: 'ratking.png',
    frame: [16, 16],
    anims: {
      idleAnim: { fps: 2, loop: true, frames: [0, 0, 0, 1] },
      runAnim: { fps: 10, loop: true, frames: [2, 3, 4, 5, 6] },
      attackAnim: { fps: 15, frames: [0] },
      dieAnim: { fps: 10, frames: [0] },
    },
  },
  'sprites.RatSprite': {
    texture: 'rat.png',
    frame: [16, 15],
    anims: {
      idleAnim: { fps: 2, loop: true, frames: [0, 0, 0, 1] },
      runAnim: { fps: 10, loop: true, frames: [6, 7, 8, 9, 10] },
      attackAnim: { fps: 15, frames: [2, 3, 4, 5, 0] },
      dieAnim: { fps: 10, frames: [11, 12, 13, 14] },
    },
  },
  'sprites.RottingFistSprite': {
    texture: 'rotting_fist.png',
    frame: [24, 17],
    anims: {
      idleAnim: { fps: 2, loop: true, frames: [0, 0, 1] },
      runAnim: { fps: 3, loop: true, frames: [0, 1] },
      attackAnim: { fps: 2, frames: [0] },
      dieAnim: { fps: 10, frames: [0, 2, 3, 4] },
    },
  },
  'sprites.ScorpioSprite': {
    texture: 'scorpio.png',
    frame: [18, 17],
    anims: {
      idleAnim: { fps: 12, loop: true, frames: [0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 1, 2, 1, 2] },
      runAnim: { fps: 8, loop: true, frames: [5, 5, 6, 6] },
      attackAnim: { fps: 15, frames: [0, 3, 4] },
      dieAnim: { fps: 12, frames: [0, 7, 8, 9, 10] },
    },
  },
  'sprites.SeniorSprite': {
    texture: 'monk.png',
    frame: [15, 14],
    anims: {
      idleAnim: { fps: 6, loop: true, frames: [18, 17, 18, 19] },
      runAnim: { fps: 15, loop: true, frames: [28, 29, 30, 31, 32, 33] },
      attackAnim: { fps: 12, frames: [20, 21, 20, 21] },
      kickAnim: { fps: 10, frames: [22, 23, 22] },
      dieAnim: { fps: 15, frames: [18, 24, 25, 25, 26, 27] },
    },
  },
  'sprites.ShamanSprite': {
    texture: 'shaman.png',
    frame: [12, 15],
    anims: {
      idleAnim: { fps: 2, loop: true, frames: [0, 0, 0, 1, 0, 0, 1, 1] },
      runAnim: { fps: 12, loop: true, frames: [4, 5, 6, 7] },
      attackAnim: { fps: 12, frames: [2, 3, 0] },
      dieAnim: { fps: 12, frames: [8, 9, 10] },
    },
  },
  'sprites.SheepSprite': {
    texture: 'sheep.png',
    frame: [16, 15],
    anims: {
      idleAnim: { fps: 8, loop: true, frames: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 0] },
      dieAnim: { fps: 20, frames: [0] },
    },
  },
  'sprites.ShieldedSprite': {
    texture: 'brute.png',
    frame: [12, 16],
    anims: {
      idleAnim: { fps: 2, loop: true, frames: [21, 21, 21, 22, 21, 21, 22, 22] },
      runAnim: { fps: 12, loop: true, frames: [25, 26, 27, 28] },
      attackAnim: { fps: 12, frames: [23, 24] },
      dieAnim: { fps: 12, frames: [29, 30, 31] },
    },
  },
  'sprites.ShopkeeperSprite': {
    texture: 'shopkeeper.png',
    frame: [14, 14],
    anims: {
      idleAnim: { fps: 10, loop: true, frames: [1, 1, 1, 1, 1, 0, 0, 0, 0] },
      dieAnim: { fps: 20, frames: [0] },
    },
  },
  'sprites.SkeletonSprite': {
    texture: 'skeleton.png',
    frame: [12, 15],
    anims: {
      idleAnim: { fps: 12, loop: true, frames: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3] },
      runAnim: { fps: 15, loop: true, frames: [4, 5, 6, 7, 8, 9] },
      attackAnim: { fps: 15, frames: [14, 15, 16] },
      dieAnim: { fps: 12, frames: [10, 11, 12, 13] },
    },
  },
  'sprites.SpinnerSprite': {
    texture: 'spinner.png',
    frame: [16, 16],
    anims: {
      idleAnim: { fps: 10, loop: true, frames: [0, 0, 0, 0, 0, 1, 0, 1] },
      runAnim: { fps: 15, loop: true, frames: [0, 2, 0, 3] },
      attackAnim: { fps: 12, frames: [0, 4, 5, 0] },
      dieAnim: { fps: 12, frames: [6, 7, 8, 9] },
    },
  },
  'sprites.StatueSprite': {
    texture: 'statue.png',
    frame: [12, 15],
    anims: {
      idleAnim: { fps: 2, loop: true, frames: [0, 0, 0, 0, 0, 1, 1] },
      runAnim: { fps: 15, loop: true, frames: [2, 3, 4, 5, 6, 7] },
      attackAnim: { fps: 12, frames: [8, 9, 10] },
      dieAnim: { fps: 5, frames: [11, 12, 13, 14, 15, 15] },
    },
  },
  'sprites.SuccubusSprite': {
    texture: 'succubus.png',
    frame: [12, 15],
    anims: {
      // A long still idle with one slow blink in it.
      idleAnim: { fps: 8, loop: true, frames: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 2, 2, 2, 1] },
      runAnim: { fps: 15, loop: true, frames: [3, 4, 5, 6, 7, 8] },
      attackAnim: { fps: 12, frames: [9, 10, 11] },
      dieAnim: { fps: 10, frames: [12] },
    },
  },
  'sprites.SwarmSprite': {
    texture: 'swarm.png',
    frame: [16, 16],
    anims: {
      idleAnim: { fps: 15, loop: true, frames: [0, 1, 2, 3, 4, 5] },
      runAnim: { fps: 15, loop: true, frames: [0, 1, 2, 3, 4, 5] },
      attackAnim: { fps: 20, frames: [6, 7, 8, 9] },
      dieAnim: { fps: 15, frames: [10, 11, 12, 13, 14] },
    },
  },
  'sprites.TenguSprite': {
    texture: 'tengu.png',
    frame: [14, 16],
    anims: {
      idleAnim: { fps: 2, loop: true, frames: [0, 0, 0, 1] },
      runAnim: { fps: 15, frames: [2, 3, 4, 5, 0] },
      attackAnim: { fps: 15, frames: [6, 7, 7, 0] },
      dieAnim: { fps: 8, frames: [8, 9, 10, 10, 10, 10, 10, 10] },
    },
  },
  'sprites.ThiefSprite': {
    texture: 'thief.png',
    frame: [12, 13],
    anims: {
      idleAnim: { fps: 1, loop: true, frames: [0, 0, 0, 1, 0, 0, 0, 0, 1] },
      runAnim: { fps: 15, loop: true, frames: [0, 0, 2, 3, 3, 4] },
      dieAnim: { fps: 10, frames: [5, 6, 7, 8, 9] },
      attackAnim: { fps: 12, frames: [10, 11, 12, 0] },
    },
  },
  'sprites.UndeadSprite': {
    texture: 'undead.png',
    frame: [12, 16],
    anims: {
      idleAnim: { fps: 12, loop: true, frames: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3] },
      runAnim: { fps: 15, loop: true, frames: [4, 5, 6, 7, 8, 9] },
      attackAnim: { fps: 15, frames: [14, 15, 16] },
      dieAnim: { fps: 12, frames: [10, 11, 12, 13] },
    },
  },
  'sprites.WandmakerSprite': {
    texture: 'wandmaker.png',
    frame: [12, 14],
    anims: {
      idleAnim: {
        fps: 10,
        loop: true,
        frames: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 3, 3, 3, 3, 3, 2, 1],
      },
      runAnim: { fps: 20, loop: true, frames: [0] },
      dieAnim: { fps: 20, frames: [0] },
    },
  },
  'sprites.WarlockSprite': {
    texture: 'warlock.png',
    frame: [12, 15],
    anims: {
      idleAnim: { fps: 2, loop: true, frames: [0, 0, 0, 1, 0, 0, 1, 1] },
      runAnim: { fps: 15, loop: true, frames: [0, 2, 3, 4] },
      attackAnim: { fps: 12, frames: [0, 5, 6] },
      dieAnim: { fps: 15, frames: [0, 7, 8, 8, 9, 10] },
    },
  },
  'sprites.WraithSprite': {
    texture: 'wraith.png',
    frame: [14, 15],
    anims: {
      idleAnim: { fps: 5, loop: true, frames: [0, 1] },
      runAnim: { fps: 10, loop: true, frames: [0, 1] },
      attackAnim: { fps: 10, frames: [0, 2, 3] },
      dieAnim: { fps: 8, frames: [0, 4, 5, 6, 7] },
    },
  },
  'sprites.YogSprite': {
    texture: 'yog.png',
    frame: [20, 19],
    anims: {
      // It never moves, so idle is the whole performance: three eyes blinking.
      idleAnim: { fps: 10, loop: true, frames: [0, 1, 2, 2, 1, 0, 3, 4, 4, 3, 0, 5, 6, 6, 5] },
      runAnim: { fps: 12, loop: true, frames: [0] },
      attackAnim: { fps: 12, frames: [0] },
      dieAnim: { fps: 10, frames: [0, 7, 8, 9] },
    },
  },
}
