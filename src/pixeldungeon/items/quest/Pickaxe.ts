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
import { Sample } from '@/watabou/noosa/audio/Sample'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Hunger } from '@/pixeldungeon/actors/buffs/Hunger'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Bat } from '@/pixeldungeon/actors/mobs/Bat'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { Weapon } from '@/pixeldungeon/items/weapon/Weapon'
import { Level } from '@/pixeldungeon/levels/Level'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { Glowing } from '@/pixeldungeon/sprites/ItemSprite'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { DarkGold } from './DarkGold'

const TXT_NO_VEIN = 'There is no dark gold vein near you to mine'

const BLOODY = new Glowing(0x550000)

const BLOODSTAINED = 'bloodStained'

/**
 * The troll's pickaxe. It mines dark gold out of the veins in the caves'
 * walls, and doubles as a weapon -- which, for the blood quest, has to be the
 * thing that kills a bat.
 */
export class Pickaxe extends Weapon {
  public static readonly AC_MINE = 'MINE'
  public static readonly TIME_TO_MINE = 2

  public bloodStained = false

  constructor() {
    super()

    this.name = 'pickaxe'
    this.image = ItemSpriteSheet.PICKAXE

    this.unique = true

    this.defaultAction = Pickaxe.AC_MINE

    this.STR = 14
  }

  public override min(): number {
    return 3
  }

  public override max(): number {
    return 12
  }

  public override actions(hero: Hero): string[] {
    const actions = super.actions(hero)
    actions.push(Pickaxe.AC_MINE)
    return actions
  }

  public override execute(hero: Hero, action: string): void {
    if (action !== Pickaxe.AC_MINE) {
      super.execute(hero, action)
      return
    }

    // The veins are only in the caves.
    if (Dungeon.depth < 11 || Dungeon.depth > 15) {
      GLog.w(TXT_NO_VEIN)
      return
    }

    for (const n of Level.NEIGHBOURS8) {
      const pos = hero.pos + n
      if (Dungeon.level.map[pos] !== Terrain.WALL_DECO) {
        continue
      }

      hero.spend(Pickaxe.TIME_TO_MINE)
      hero.busy()

      hero.sprite?.attack(pos, {
        call: () => {
          CellEmitter.center(pos)?.burst(Speck.factory(Speck.STAR), 7)
          Sample.INSTANCE.play(Assets.SND_EVOKE)

          // A vein gives one piece and is spent.
          Level.set(pos, Terrain.WALL)
          GameScene.updateMapCell(pos)

          const gold = new DarkGold()
          if (gold.doPickUp(hero)) {
            GLog.i(Hero.TXT_YOU_NOW_HAVE, gold.getName())
          } else {
            Dungeon.level.drop(gold, hero.pos).sprite?.drop()
          }

          // Mining is hungry work.
          const hunger = hero.buff(Hunger)
          if (hunger !== null && !hunger.isStarving()) {
            hunger.satisfy(-Hunger.STARVING / 10)
            BuffIndicator.refreshHero()
          }

          hero.onOperateComplete()
        },
      })
      return
    }

    GLog.w(TXT_NO_VEIN)
  }

  public override isUpgradable(): boolean {
    return false
  }

  public override isIdentified(): boolean {
    return true
  }

  /**
   * Bloodied by striking the killing blow on a bat. Deliberately not calling
   * super: upstream's pickaxe neither enchants nor learns its level by use.
   */
  public override proc(_attacker: Char, defender: Char, damage: number): void {
    if (!this.bloodStained && defender instanceof Bat && defender.HP <= damage) {
      this.bloodStained = true
      this.updateQuickslot()
    }
  }

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(BLOODSTAINED, this.bloodStained)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    this.bloodStained = bundle.getBoolean(BLOODSTAINED)
  }

  public override glowing(): Glowing | null {
    return this.bloodStained ? BLOODY : null
  }

  public override info(): string {
    return 'This is a large and sturdy tool for breaking rocks. Probably it can be used as a weapon.'
  }
}

registerClass('com.watabou.pixeldungeon.items.quest.Pickaxe', Pickaxe)
