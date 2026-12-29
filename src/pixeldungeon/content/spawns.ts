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

import type { SpawnsDef } from './types'

/**
 * Who a floor spawns, as upstream 1.9.1's Bestiary has it: weights and mob
 * ids, by depth. Held to the code it replaced by \`tables.snapshot.test.ts\`.
 */
export const SPAWNS: SpawnsDef = {
  depths: {
    1: [[1, 'Rat']],
    2: [
      [1, 'Rat'],
      [1, 'Gnoll'],
    ],
    3: [
      [1, 'Rat'],
      [2, 'Gnoll'],
      [1, 'Crab'],
      [0.02, 'Swarm'],
    ],
    4: [
      [1, 'Rat'],
      [2, 'Gnoll'],
      [3, 'Crab'],
      [0.02, 'Swarm'],
      [0.01, 'Skeleton'],
      [0.01, 'Thief'],
    ],
    5: [[1, 'Goo']],
    6: [
      [4, 'Skeleton'],
      [2, 'Thief'],
      [1, 'Swarm'],
      [0.2, 'Shaman'],
    ],
    7: [
      [3, 'Skeleton'],
      [1, 'Shaman'],
      [1, 'Thief'],
      [1, 'Swarm'],
    ],
    8: [
      [3, 'Skeleton'],
      [2, 'Shaman'],
      [1, 'Gnoll'],
      [1, 'Thief'],
      [1, 'Swarm'],
      [0.02, 'Bat'],
    ],
    9: [
      [3, 'Skeleton'],
      [3, 'Shaman'],
      [1, 'Thief'],
      [1, 'Swarm'],
      [0.02, 'Bat'],
      [0.01, 'Brute'],
    ],
    10: [[1, 'Tengu']],
    11: [
      [1, 'Bat'],
      [0.2, 'Brute'],
    ],
    12: [
      [1, 'Bat'],
      [1, 'Brute'],
      [0.2, 'Spinner'],
    ],
    13: [
      [1, 'Bat'],
      [3, 'Brute'],
      [1, 'Shaman'],
      [1, 'Spinner'],
      [0.02, 'Elemental'],
    ],
    14: [
      [1, 'Bat'],
      [3, 'Brute'],
      [1, 'Shaman'],
      [4, 'Spinner'],
      [0.02, 'Elemental'],
      [0.01, 'Monk'],
    ],
    15: [[1, 'DM300']],
    16: [
      [1, 'Elemental'],
      [1, 'Warlock'],
      [0.2, 'Monk'],
    ],
    17: [
      [1, 'Elemental'],
      [1, 'Monk'],
      [1, 'Warlock'],
    ],
    18: [
      [1, 'Elemental'],
      [2, 'Monk'],
      [1, 'Golem'],
      [1, 'Warlock'],
    ],
    19: [
      [1, 'Elemental'],
      [2, 'Monk'],
      [3, 'Golem'],
      [1, 'Warlock'],
      [0.02, 'Succubus'],
    ],
    20: [[1, 'King']],
    22: [
      [1, 'Succubus'],
      [1, 'Eye'],
    ],
    23: [
      [1, 'Succubus'],
      [2, 'Eye'],
      [1, 'Scorpio'],
    ],
    24: [
      [1, 'Succubus'],
      [2, 'Eye'],
      [3, 'Scorpio'],
    ],
    25: [[1, 'Yog']],
  },
  // Depth 21 (the shop) and below the last floor.
  otherwise: [[1, 'Eye']],
  // One in this many comes out as its rare variant.
  rareOneIn: 30,
  rare: {
    Rat: 'Albino',
    Thief: 'Bandit',
    Brute: 'Shielded',
    Monk: 'Senior',
    Scorpio: 'Acidic',
  },
}
