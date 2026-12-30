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

/** The tips, read when shown, so a mod's text is the one shown. */
const TIPS = (): string[] => [
  text('levels.features.Sign.TIPS.0'),
  text('levels.features.Sign.TIPS.1'),
  text('levels.features.Sign.TIPS.2'),
  text('levels.features.Sign.TIPS.3'),
  text('levels.features.Sign.TIPS.4'),
  text('levels.features.Sign.TIPS.5'),
  text('levels.features.Sign.TIPS.6'),
  text('levels.features.Sign.TIPS.7'),
  text('levels.features.Sign.TIPS.8'),
  text('levels.features.Sign.TIPS.9'),
  text('levels.features.Sign.TIPS.10'),
  text('levels.features.Sign.TIPS.11'),
  text('levels.features.Sign.TIPS.12'),
  text('levels.features.Sign.TIPS.13'),
  text('levels.features.Sign.TIPS.14'),
  text('levels.features.Sign.TIPS.15'),
  text('levels.features.Sign.TIPS.16'),
  text('levels.features.Sign.TIPS.17'),
  text('levels.features.Sign.TIPS.18'),
  text('levels.features.Sign.TIPS.19'),
  text('levels.features.Sign.TIPS.20'),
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

      if (index < TIPS().length) {
        late.GameScene.show(new late.WndMessage(TIPS()[index]))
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
