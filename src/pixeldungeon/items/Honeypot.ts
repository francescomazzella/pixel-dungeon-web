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
import { AlphaTweener } from '@/watabou/noosa/tweeners/AlphaTweener'
import { Random } from '@/watabou/utils/Random'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Pushing } from '@/pixeldungeon/effects/Pushing'
import { Splash } from '@/pixeldungeon/effects/Splash'
import { Item } from '@/pixeldungeon/items/Item'
import { bindLate, late } from '@/pixeldungeon/late'
import { Level } from '@/pixeldungeon/levels/Level'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'

/**
 * A golden bee in a pot. Shattered -- thrown, or broken in hand -- it lets the
 * bee out to fight for whoever freed it.
 *
 * The bee comes through `late`: it is a Mob, and the items sit inside the
 * mobs' own import graph.
 */
export class Honeypot extends Item {
  public static readonly AC_SHATTER = 'SHATTER'

  constructor() {
    super()

    this.name = 'honeypot'
    this.image = ItemSpriteSheet.HONEYPOT
    this.defaultAction = Item.AC_THROW
    this.stackable = true
  }

  public override actions(hero: Hero): string[] {
    const actions = super.actions(hero)
    actions.push(Honeypot.AC_SHATTER)
    return actions
  }

  public override execute(hero: Hero, action: string = this.defaultAction): void {
    if (action === Honeypot.AC_SHATTER) {
      hero.sprite?.zap(hero.pos)
      Honeypot.shatter(hero.pos)

      this.detach(hero.belongings.backpack)
      hero.spendAndNext(Honeypot.TIME_TO_THROW)
    } else {
      super.execute(hero, action)
    }
  }

  protected override onThrow(cell: number): void {
    if (Level.pit[cell]) {
      super.onThrow(cell)
    } else {
      Honeypot.shatter(cell)
    }
  }

  /** Upstream's private instance `shatter`; it reads nothing of the pot. */
  private static shatter(pos: number): void {
    Sample.INSTANCE.play(Assets.SND_SHATTER)

    if (Dungeon.visible[pos]) {
      Splash.atCell(pos, 0xffd500, 5)
    }

    let newPos = pos
    if (Actor.findChar(pos) !== null) {
      const candidates: number[] = []
      const passable = Level.passable

      for (const n of Level.NEIGHBOURS4) {
        const c = pos + n
        if (passable[c] && Actor.findChar(c) === null) {
          candidates.push(c)
        }
      }

      newPos = candidates.length > 0 ? Random.element(candidates) : -1
    }

    if (newPos !== -1) {
      const bee = new late.Bee()
      bee.spawn(Dungeon.depth)
      bee.HP = bee.HT
      bee.pos = newPos

      late.GameScene.addMob(bee)
      Actor.addDelayed(new Pushing(bee, pos, newPos), -1)

      const sprite = bee.sprite
      if (sprite !== null) {
        sprite.setAlpha(0)
        sprite.parent?.add(new AlphaTweener(sprite, 1, 0.15))
      }
      Sample.INSTANCE.play(Assets.SND_BEE)
    }
  }

  public override isUpgradable(): boolean {
    return false
  }

  public override isIdentified(): boolean {
    return true
  }

  public override price(): number {
    return 50 * this.quantity
  }

  public override info(): string {
    return "There is not much honey in this small honeypot, but there is a golden bee there and it doesn't want to leave it."
  }
}

registerClass('com.watabou.pixeldungeon.items.Honeypot', Honeypot)
bindLate('Honeypot', Honeypot)
