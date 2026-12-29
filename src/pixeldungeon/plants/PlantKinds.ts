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

import './Plant'
import './Firebloom'
import './Icecap'
import './Sorrowmoss'
import './Dreamweed'
import './Sungrass'
import './Earthroot'
import './Fadeleaf'
import './Rotberry'

/**
 * Loads the seeds, which content/loot.ts names in Generator's SEED row.
 *
 * No upstream counterpart. Upstream lists the seeds inside Generator; the
 * port once filled the row from here, because Generator sits inside Actor's
 * import graph and importing Seed (an Item, whose Plant needs Buff) from it
 * would evaluate Buff before Actor exists. The row is data now, resolved by
 * name, so this only has to load them; registry does, at this point in its
 * order.
 */
