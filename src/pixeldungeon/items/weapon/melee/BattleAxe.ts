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

export class BattleAxe extends MeleeWeapon {
  constructor() {
    super(4, 1.2, 1)

    this.name = 'battle axe'
    this.image = ItemSpriteSheet.BATTLE_AXE
  }

  public override desc(): string {
    return 'The enormous steel head of this battle axe puts considerable heft behind each stroke.'
  }
}

registerClass('com.watabou.pixeldungeon.items.weapon.melee.BattleAxe', BattleAxe)
