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
import { Game } from '@/watabou/noosa/Game'
import { Sample } from '@/watabou/noosa/audio/Sample'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Item } from '@/pixeldungeon/items/Item'
import { bindLate, late } from '@/pixeldungeon/late'
import { Level } from '@/pixeldungeon/levels/Level'
import { Glowing } from '@/pixeldungeon/sprites/ItemSprite'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'

const TXT_PREVENTING = "Strong magic aura of this place prevents you from using the lloyd's beacon!"

const TXT_CREATURES =
  "Psychic aura of neighbouring creatures doesn't allow you to use the lloyd's beacon at this moment."

const TXT_RETURN =
  "The lloyd's beacon is successfully set at your current location, now you can return here anytime."

const TXT_INFO =
  "Lloyd's beacon is an intricate magic device, that allows you to return to a place you have already been."

const TXT_SET = '\n\nThis beacon was set somewhere on the level %d of Pixel Dungeon.'

const DEPTH = 'depth'
const POS = 'pos'

const WHITE = new Glowing(0xffffff)

/**
 * Goo's prize: set it anywhere, and later return there in a step -- across
 * floors, by way of the InterlevelScene's RETURN mode.
 *
 * InterlevelScene and WandOfBlink come through `late`: the scene reaches Mob,
 * and Goo, a Mob, drops this.
 */
export class LloydsBeacon extends Item {
  public static readonly TIME_TO_USE = 1

  public static readonly AC_SET = 'SET'
  public static readonly AC_RETURN = 'RETURN'

  private returnDepth = -1
  private returnPos = 0

  constructor() {
    super()

    this.name = "lloyd's beacon"
    this.image = ItemSpriteSheet.BEACON

    this.unique = true
  }

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(DEPTH, this.returnDepth)
    if (this.returnDepth !== -1) {
      bundle.put(POS, this.returnPos)
    }
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    this.returnDepth = bundle.getInt(DEPTH)
    this.returnPos = bundle.getInt(POS)
  }

  public override actions(hero: Hero): string[] {
    const actions = super.actions(hero)

    actions.push(LloydsBeacon.AC_SET)
    if (this.returnDepth !== -1) {
      actions.push(LloydsBeacon.AC_RETURN)
    }

    return actions
  }

  public override execute(hero: Hero, action: string = this.defaultAction): void {
    if (action === LloydsBeacon.AC_SET || action === LloydsBeacon.AC_RETURN) {
      if (Dungeon.bossLevel()) {
        hero.spend(LloydsBeacon.TIME_TO_USE)
        GLog.w(TXT_PREVENTING)
        return
      }

      for (const d of Level.NEIGHBOURS8) {
        if (Actor.findChar(hero.pos + d) !== null) {
          GLog.w(TXT_CREATURES)
          return
        }
      }
    }

    if (action === LloydsBeacon.AC_SET) {
      this.returnDepth = Dungeon.depth
      this.returnPos = hero.pos

      hero.spend(LloydsBeacon.TIME_TO_USE)
      hero.busy()

      hero.sprite?.operate(hero.pos)
      Sample.INSTANCE.play(Assets.SND_BEACON)

      GLog.i(TXT_RETURN)
    } else if (action === LloydsBeacon.AC_RETURN) {
      if (this.returnDepth === Dungeon.depth) {
        this.reset()
        late.WandOfBlink.appear(hero, this.returnPos)
        Dungeon.level.press(this.returnPos, hero)
        Dungeon.observe()
      } else {
        const InterlevelScene = late.InterlevelScene
        InterlevelScene.mode = 'RETURN'
        InterlevelScene.returnDepth = this.returnDepth
        InterlevelScene.returnPos = this.returnPos
        this.reset()
        Game.switchScene(InterlevelScene)
      }
    } else {
      super.execute(hero, action)
    }
  }

  public reset(): void {
    this.returnDepth = -1
  }

  public override isUpgradable(): boolean {
    return false
  }

  public override isIdentified(): boolean {
    return true
  }

  public override glowing(): Glowing | null {
    return this.returnDepth !== -1 ? WHITE : null
  }

  public override info(): string {
    return TXT_INFO + (this.returnDepth === -1 ? '' : Utils.format(TXT_SET, this.returnDepth))
  }
}

registerClass('com.watabou.pixeldungeon.items.LloydsBeacon', LloydsBeacon)
bindLate('LloydsBeacon', LloydsBeacon)
