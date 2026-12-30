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
import { Random } from '@/watabou/utils/Random'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Badges } from '@/pixeldungeon/Badges'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { ResultDescriptions } from '@/pixeldungeon/ResultDescriptions'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { Glowing } from '@/pixeldungeon/sprites/ItemSprite'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Glyph, type Armor } from '../Armor'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_VISCOSITY = (): string => text('items.armor.glyphs.Viscosity.TXT_VISCOSITY')
const PURPLE = new Glowing(0x8844cc)

/**
 * Takes the blow away and gives it back a point at a time.
 *
 * The only glyph whose `proc` returns something other than the damage it was
 * given: it returns 0, and the wound arrives later.
 */
export class Viscosity extends Glyph {
  public override proc(armor: Armor, _attacker: Char, defender: Char, damage: number): number {
    if (damage === 0) {
      return 0
    }

    const level = Math.max(0, armor.effectiveLevel())

    if (Random.Int(level + 7) < 6) {
      return damage
    }

    let debuff = defender.buff(DeferedDamage)
    if (debuff === null) {
      debuff = new DeferedDamage()
      debuff.attachTo(defender)
    }
    debuff.prolong(damage)

    defender.sprite?.showStatus(CharSprite.WARNING, text('items.armor.glyphs.Viscosity.proc.status1'), damage)

    return 0
  }

  public override name(armorName: string): string {
    return Utils.format(TXT_VISCOSITY(), armorName)
  }

  public override glowing(): Glowing {
    return PURPLE
  }
}

const DAMAGE = 'damage'

/** The debt viscosity leaves behind: one point of damage a turn until it is paid. */
export class DeferedDamage extends Buff {
  protected damage = 0

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(DAMAGE, this.damage)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    this.damage = bundle.getInt(DAMAGE)
  }

  public override attachTo(target: Char): boolean {
    if (!super.attachTo(target)) {
      return false
    }
    this.postpone(Actor.TICK)
    return true
  }

  public prolong(damage: number): void {
    this.damage += damage
  }

  public override icon(): number {
    return BuffIndicator.DEFERRED
  }

  public override toString(): string {
    return Utils.format('Defered damage (%d)', this.damage)
  }

  public override act(): boolean {
    if (!this.target.isAlive()) {
      this.detach()
      return true
    }

    this.target.damage(1, this)

    if (this.target === Dungeon.hero && !this.target.isAlive()) {
      // Upstream marks this FIXME: the glyph is named by hand rather than
      // asked for its own name.
      Dungeon.fail(Utils.format(ResultDescriptions.GLYPH, 'enchantment of viscosity', Dungeon.depth))
      GLog.n(text('items.armor.glyphs.Viscosity.DeferedDamage.act.log1'))
      Badges.validateDeathFromGlyph()
    }

    this.spend(Actor.TICK)
    if (--this.damage <= 0) {
      this.detach()
    }

    return true
  }
}

registerClass('com.watabou.pixeldungeon.items.armor.glyphs.Viscosity', Viscosity)
registerClass('com.watabou.pixeldungeon.items.armor.glyphs.Viscosity$DeferedDamage', DeferedDamage)
