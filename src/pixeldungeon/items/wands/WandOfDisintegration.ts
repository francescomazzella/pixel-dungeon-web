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

import { notPorted } from '@/java/notPorted'
import { registerClass } from '@/java/registry'
import { Wand } from './Wand'

/**
 * STUB — the class is here so the wand still takes its place among the kinds
 * (which is what decides who gets which wood, and what a save round-trips),
 * but zapping it throws.
 *
 * Not ported: the DeathRay effect and PurpleParticle.
 */
export class WandOfDisintegration extends Wand {
  constructor() {
    super()

    this.name = 'Wand of Disintegration'
  }

  protected override onZap(_cell: number): void {
    notPorted('WandOfDisintegration.onZap (the DeathRay effect and PurpleParticle)')
  }

  public override desc(): string {
    return (
      'This wand emits a beam of destructive energy, which pierces all creatures in its way. ' +
      'The more targets it hits, the more damage it inflicts to each of them.'
    )
  }
}

registerClass('com.watabou.pixeldungeon.items.wands.WandOfDisintegration', WandOfDisintegration)
