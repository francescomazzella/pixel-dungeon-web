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

import type { FloorDef, LevelsDef } from './types'

/**
 * The dungeon's floors, as upstream builds them: which level each depth is
 * (Dungeon.newLevel's switch, bossLevel and shopOnLevel), the special rooms
 * (Room.SPECIALS, in upstream's order), and each region's look, water,
 * grass, traps and room sizes (the level classes' tilesTex, water, grass,
 * trapChances and minRoomSize).
 *
 * How a level is laid out stays in its class: the rooms, the boss arenas.
 * Web addition (PORTING.md, "Content as data").
 */

const floor = (level: string, more: Omit<FloorDef, 'level'> = {}): FloorDef => ({
  level: 'levels.' + level,
  ...more,
})

export const LEVELS: LevelsDef = {
  floors: {
    1: floor('SewerLevel'),
    2: floor('SewerLevel'),
    3: floor('SewerLevel'),
    4: floor('SewerLevel'),
    5: floor('SewerBossLevel', { boss: true }),
    6: floor('PrisonLevel', { shop: true }),
    7: floor('PrisonLevel'),
    8: floor('PrisonLevel'),
    9: floor('PrisonLevel'),
    10: floor('PrisonBossLevel', { boss: true }),
    11: floor('CavesLevel', { shop: true }),
    12: floor('CavesLevel'),
    13: floor('CavesLevel'),
    14: floor('CavesLevel'),
    15: floor('CavesBossLevel', { boss: true }),
    16: floor('CityLevel', { shop: true }),
    17: floor('CityLevel'),
    18: floor('CityLevel'),
    19: floor('CityLevel'),
    20: floor('CityBossLevel', { boss: true }),
    21: floor('LastShopLevel'),
    22: floor('HallsLevel'),
    23: floor('HallsLevel'),
    24: floor('HallsLevel'),
    25: floor('HallsBossLevel', { boss: true }),
    26: floor('LastLevel'),
  },
  below: 'levels.DeadEndLevel',
  specials: [
    'ARMORY',
    'WEAK_FLOOR',
    'MAGIC_WELL',
    'CRYPT',
    'POOL',
    'GARDEN',
    'LIBRARY',
    'TREASURY',
    'TRAPS',
    'STORAGE',
    'STATUE',
    'LABORATORY',
    'VAULT',
    'ALTAR',
  ],
  regions: {
    'levels.SewerLevel': {
      tiles: 'tiles0.png',
      waterTiles: 'water0.png',
      water: { fill: 0.45, feelingFill: 0.6, smooth: 5 },
      grass: { fill: 0.4, feelingFill: 0.6, smooth: 4 },
    },
    'levels.SewerBossLevel': {
      tiles: 'tiles0.png',
      waterTiles: 'water0.png',
      water: { fill: 0.5, smooth: 5 },
      grass: { fill: 0.4, smooth: 4 },
    },
    'levels.PrisonLevel': {
      tiles: 'tiles1.png',
      waterTiles: 'water1.png',
      water: { fill: 0.45, feelingFill: 0.65, smooth: 4 },
      grass: { fill: 0.4, feelingFill: 0.6, smooth: 3 },
    },
    'levels.PrisonBossLevel': {
      tiles: 'tiles1.png',
      waterTiles: 'water1.png',
      water: { fill: 0.45, smooth: 5 },
      grass: { fill: 0.3, smooth: 4 },
    },
    'levels.CavesLevel': {
      tiles: 'tiles2.png',
      waterTiles: 'water2.png',
      water: { fill: 0.45, feelingFill: 0.6, smooth: 6 },
      grass: { fill: 0.35, feelingFill: 0.55, smooth: 3 },
    },
    'levels.CavesBossLevel': { tiles: 'tiles2.png', waterTiles: 'water2.png' },
    'levels.CityLevel': {
      tiles: 'tiles3.png',
      waterTiles: 'water3.png',
      water: { fill: 0.45, feelingFill: 0.65, smooth: 4 },
      grass: { fill: 0.4, feelingFill: 0.6, smooth: 3 },
    },
    'levels.CityBossLevel': { tiles: 'tiles3.png', waterTiles: 'water3.png' },
    'levels.LastShopLevel': {
      tiles: 'tiles3.png',
      waterTiles: 'water3.png',
      water: { fill: 0.35, smooth: 4 },
      grass: { fill: 0.3, smooth: 3 },
    },
    'levels.HallsLevel': {
      tiles: 'tiles4.png',
      waterTiles: 'water4.png',
      water: { fill: 0.4, feelingFill: 0.55, smooth: 6 },
      grass: { fill: 0.3, feelingFill: 0.55, smooth: 3 },
      rooms: [6, 9],
    },
    'levels.HallsBossLevel': { tiles: 'tiles4.png', waterTiles: 'water4.png' },
    'levels.LastLevel': { tiles: 'tiles4.png', waterTiles: 'water4.png' },
    // Upstream's oddity, kept: cave walls over the halls' water.
    'levels.DeadEndLevel': { tiles: 'tiles2.png', waterTiles: 'water4.png' },
  },
  defaults: {
    water: { fill: 0.45, feelingFill: 0.6, smooth: 5 },
    grass: { fill: 0.4, feelingFill: 0.6, smooth: 4 },
    traps: { toxic: 1, fire: 1, paralytic: 1, poison: 1, alarm: 1, lightning: 1, gripping: 1, summoning: 1 },
    rooms: [7, 9],
  },
}
