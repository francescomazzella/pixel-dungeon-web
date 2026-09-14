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
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { Armor } from './Armor'

export class MailArmor extends Armor {
  constructor() {
    super(3)

    this.name = 'mail armor'
    this.image = ItemSpriteSheet.ARMOR_MAIL
  }

  public override desc(): string {
    return 'Interlocking metal links make for a tough but flexible suit of armor.'
  }
}

registerClass('com.watabou.pixeldungeon.items.armor.MailArmor', MailArmor)
