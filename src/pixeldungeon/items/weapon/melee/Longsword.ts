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

import { registerClass } from '@/java/registry'
import { MeleeWeapon } from './MeleeWeapon'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'

export class Longsword extends MeleeWeapon {
  constructor() {
    super(4, 1, 1)

    this.name = 'longsword'
    this.image = ItemSpriteSheet.LONG_SWORD
  }

  public override desc(): string {
    return 'This towering blade inflicts heavy damage by investing its heft into every cut.'
  }
}

registerClass('com.watabou.pixeldungeon.items.weapon.melee.Longsword', Longsword)
