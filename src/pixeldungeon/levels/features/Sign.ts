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

import { Sample } from '@/watabou/noosa/audio/Sample'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { ElmoParticle } from '@/pixeldungeon/effects/particles/ElmoParticle'
import { late, optionalLate } from '@/pixeldungeon/late'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Terrain } from '../Terrain'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_DEAD_END = (): string => text('levels.features.Sign.TXT_DEAD_END')

const TIPS = [
  "Don't overestimate your strength, use weapons and armor you can handle.",
  'Not all doors in the dungeon are visible at first sight. If you are stuck, search for hidden doors.',
  'Remember, that raising your strength is not the only way to access better equipment. You can go ' +
    'the other way, lowering its strength requirement with Scrolls of Upgrade.',
  'You can spend your gold in shops on deeper levels of the dungeon. The first one is on the 6th level.',

  'Beware of Goo!',

  'Pixel-Mart - all you need for successful adventure!',
  "Identify your potions and scrolls as soon as possible. Don't put it off to the moment " +
    'when you actually need them.',
  "Being hungry doesn't hurt, but starving does hurt.",
  'Surprise attack has a better chance to hit. For example, you can ambush your enemy behind ' +
    'a closed door when you know it is approaching.',

  "Don't let The Tengu out!",

  'Pixel-Mart. Spend money. Live longer.',
  "When you're attacked by several monsters at the same time, try to retreat behind a door.",
  "If you are burning, you can't put out the fire in the water while levitating.",
  'There is no sense in possessing more than one Ankh at the same time, because you will lose them upon resurrecting.',

  'DANGER! Heavy machinery can cause injury, loss of limbs or death!',

  'Pixel-Mart. A safer life in dungeon.',
  'When you upgrade an enchanted weapon, there is a chance to destroy that enchantment.',
  'Weapons and armors deteriorate faster than wands and rings, but there are more ways to fix them.',
  'The only way to obtain a Scroll of Wipe Out is to receive it as a gift from the dungeon spirits.',

  'No weapons allowed in the presence of His Majesty!',

  'Pixel-Mart. Special prices for demon hunters!',
]

const TXT_BURN = (): string => text('levels.features.Sign.TXT_BURN')

/**
 * A signpost: a tip for this depth, or, past the last tip, a sign that burns.
 *
 * GameScene, WndMessage and DeadEndLevel come through `late`: Hero reads
 * signs, and the scene and the levels sit above Hero in the import graph.
 */
export class Sign {
  private constructor() {}

  public static read(pos: number): void {
    const deadEnd = optionalLate('DeadEndLevel')
    if (deadEnd !== null && Dungeon.level instanceof deadEnd) {
      late.GameScene.show(new late.WndMessage(TXT_DEAD_END()))
    } else {
      const index = Dungeon.depth - 1

      if (index < TIPS.length) {
        late.GameScene.show(new late.WndMessage(TIPS[index]))
      } else {
        Dungeon.level.destroy(pos)
        late.GameScene.updateMapCell(pos)
        late.GameScene.discoverTile(pos, Terrain.SIGN)

        CellEmitter.get(pos)?.burst(ElmoParticle.FACTORY, 6)
        Sample.INSTANCE.play(Assets.SND_BURNING)

        GLog.w(TXT_BURN())
      }
    }
  }
}
