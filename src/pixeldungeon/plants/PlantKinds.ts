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

import { Generator } from '@/pixeldungeon/items/Generator'
import { Seed } from './Plant'
import { Seed as FirebloomSeed } from './Firebloom'
import { Seed as IcecapSeed } from './Icecap'
import { Seed as SorrowmossSeed } from './Sorrowmoss'
import { Seed as DreamweedSeed } from './Dreamweed'
import { Seed as SungrassSeed } from './Sungrass'
import { Seed as EarthrootSeed } from './Earthroot'
import { Seed as FadeleafSeed } from './Fadeleaf'
import { Seed as RotberrySeed } from './Rotberry'

/**
 * Fills Generator's SEED row, in upstream's order.
 *
 * No upstream counterpart: upstream lists the seeds inside Generator itself.
 * Here they cannot live there. Seed extends Item and Plant needs Buff, while
 * Generator sits inside Actor's own import graph (Actor -> Mob -> Generator),
 * so a static import from Generator evaluates Buff before Actor exists and
 * the whole graph fails to load. Keeping the list on this side of the edge
 * leaves Generator importing nothing from the plants, and registry loads this
 * module at startup like every other.
 *
 * The other Kinds modules exist for a different reason -- they order the
 * labels a status handler hands out -- but the shape is the same.
 */
Generator.fillCategory(
  'SEED',
  Seed,
  [
    FirebloomSeed,
    IcecapSeed,
    SorrowmossSeed,
    DreamweedSeed,
    SungrassSeed,
    EarthrootSeed,
    FadeleafSeed,
    RotberrySeed,
  ],
  // Rotberry is 0 upstream too: its seed is a quest item, not a drop.
  [1, 1, 1, 1, 1, 1, 1, 0],
)
