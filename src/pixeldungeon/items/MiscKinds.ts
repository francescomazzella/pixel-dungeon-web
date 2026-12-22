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

import { Bomb } from './Bomb'
import { Generator } from './Generator'
import { Honeypot } from './Honeypot'
import { Item } from './Item'

/**
 * Fills Generator's MISC row: the bomb and the honeypot.
 *
 * Kept out of Generator for the reason plants/PlantKinds is: both items
 * import Actor's side of the graph (the bomb hurts and stuns, the honeypot
 * lets out a mob), and Generator sits inside it. registry loads this module
 * at startup.
 */
Generator.fillCategory('MISC', Item, [Bomb, Honeypot], [2, 1])
