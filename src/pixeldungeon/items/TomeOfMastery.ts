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

import { Content } from '@/pixeldungeon/content/Content'
import { registerClass } from '@/java/registry'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Assets } from '@/pixeldungeon/Assets'
import { Badges } from '@/pixeldungeon/Badges'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Blindness } from '@/pixeldungeon/actors/buffs/Blindness'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Fury } from '@/pixeldungeon/actors/buffs/Fury'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { type HeroSubClass, HeroSubClasses } from '@/pixeldungeon/actors/hero/HeroSubClass'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { SpellSprite } from '@/pixeldungeon/effects/SpellSprite'
import { bindLate, late } from '@/pixeldungeon/late'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Item } from './Item'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_BLINDED = (): string => text('items.TomeOfMastery.TXT_BLINDED')

/**
 * The Tome of Mastery, dropped by the second boss: reading it chooses one of
 * the hero's class's two ways of fighting. A hero who already has one is
 * offered the other -- the Tome of Remastery.
 */
export class TomeOfMastery extends Item {
  public static readonly TIME_TO_READ = 10

  public static readonly AC_READ = 'READ'

  constructor() {
    super()
    this.useDef('items.TomeOfMastery')

    this.name =
      Dungeon.hero !== null && Dungeon.hero.subClass !== 'NONE' ? 'Tome of Remastery' : 'Tome of Mastery'
  }

  public override actions(hero: Hero): string[] {
    const actions = super.actions(hero)
    actions.push(TomeOfMastery.AC_READ)
    return actions
  }

  public override execute(hero: Hero, action: string): void {
    if (action !== TomeOfMastery.AC_READ) {
      super.execute(hero, action)
      return
    }

    if (hero.buff(Blindness) !== null) {
      GLog.w(TXT_BLINDED())
      return
    }

    TomeOfMastery.curUser = hero

    // The class's two ways, from the content (content/heroes.ts).
    const [way1, way2] = late.HeroClasses.subclasses(hero.heroClass) as [HeroSubClass, HeroSubClass]
    this.read(hero, way1, way2)
  }

  /** Picking it up is enough to unlock it for the class's next heroes. */
  public override doPickUp(hero: Hero): boolean {
    Badges.validateMastery()
    return super.doPickUp(hero)
  }

  public override isUpgradable(): boolean {
    return false
  }

  public override isIdentified(): boolean {
    return true
  }

  public override info(): string {
    return (
      'This worn leather book is not that thick, but you feel somehow, ' +
      'that you can gather a lot from it. Remember though that reading ' +
      'this tome may require some time.'
    )
  }

  private read(hero: Hero, sc1: HeroSubClass, sc2: HeroSubClass): void {
    // WndChooseWay comes through `late`: it calls back into this tome.
    if (hero.subClass === sc1) {
      late.GameScene.show(new late.WndChooseWay(this, sc2))
    } else if (hero.subClass === sc2) {
      late.GameScene.show(new late.WndChooseWay(this, sc1))
    } else {
      late.GameScene.show(new late.WndChooseWay(this, sc1, sc2))
    }
  }

  /** The way is taken: the tome is spent, and reading it took a while. */
  public choose(way: HeroSubClass): void {
    const user = TomeOfMastery.curUser as Hero

    this.detach(user.belongings.backpack)

    user.spend(TomeOfMastery.TIME_TO_READ)
    user.busy()

    user.subClass = way

    user.sprite?.operate(user.pos)
    Sample.INSTANCE.play(Assets.SND_MASTERY)
    SpellSprite.show(user, SpellSprite.MASTERY)
    user.sprite?.emitter()?.burst(Speck.factory(Speck.MASTERY), 12)
    GLog.w(text('items.TomeOfMastery.choose.log1'), Utils.capitalize(HeroSubClasses.title(way) ?? ''))

    // A code mod's way brings its behaviour as a buff (content/heroes.ts).
    const buff = Content.subClass(way).buff
    if (buff !== undefined) {
      Buff.affect(user, Content.classOf<typeof Buff>(buff) as never)
    }

    // A berserker who is already badly hurt is furious at once.
    if (way === 'BERSERKER' && user.HP <= user.HT * Fury.LEVEL) {
      Buff.affect(user, Fury)
    }
  }
}

registerClass('com.watabou.pixeldungeon.items.TomeOfMastery', TomeOfMastery)

// Tengu drops it and HeroClass gives it to an unlocked class; both sit
// beneath the items, so they reach it through `late`.
bindLate('TomeOfMastery', TomeOfMastery)
