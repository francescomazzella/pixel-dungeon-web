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

import { registerClass, registerType } from '@/java/registry'
import type { NoArgType, Type } from '@/java/lang'
import { skipped } from '@/java/notPorted'
import { Random } from '@/watabou/utils/Random'
import { Sample } from '@/watabou/noosa/audio/Sample'
import type { Bundle, Bundlable } from '@/watabou/utils/Bundle'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Barkskin } from '@/pixeldungeon/actors/buffs/Barkskin'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { LeafParticle } from '@/pixeldungeon/effects/particles/LeafParticle'
import { Item } from '@/pixeldungeon/items/Item'
import { Level } from '@/pixeldungeon/levels/Level'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { bindLate, late, optionalLate } from '@/pixeldungeon/late'
import type { PlantSprite } from '@/pixeldungeon/sprites/PlantSprite'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { text } from '@/pixeldungeon/content/Strings'

/**
 * Something growing in the floor. Stepping on it sets it off and kills it;
 * a Warden gets barkskin from the touch and sometimes a cutting on the way out.
 */
export class Plant implements Bundlable {
  public plantName = ''

  public image = 0
  public pos = 0

  public sprite: PlantSprite | null = null

  public activate(ch: Char | null): void {
    if (ch instanceof Hero && ch.subClass === 'WARDEN') {
      Buff.affect(ch, Barkskin)?.setLevel(Math.floor(ch.HT / 3))
    }

    this.wither()
  }

  public wither(): void {
    Dungeon.level.uproot(this.pos)

    this.sprite?.kill()
    if (Dungeon.visible[this.pos]) {
      CellEmitter.get(this.pos)?.burst(LeafParticle.GENERAL, 6)
    }

    if (Dungeon.hero !== null && Dungeon.hero.subClass === 'WARDEN') {
      if (Random.Int(5) === 0) {
        // Generator comes through `late`: it imports every seed to fill its
        // SEED row, so importing it back here would be a plain two-way cycle.
        Dungeon.level.drop(late.Generator.random('SEED'), this.pos).sprite?.drop()
      }
      // Dewdrop comes through `late`; see late.ts for why.
      const Dewdrop = optionalLate('Dewdrop')
      if (Dewdrop !== null && Random.Int(5) === 0) {
        Dungeon.level.drop(new Dewdrop(), this.pos).sprite?.drop()
      }
    }
  }

  private static readonly POS = 'pos'

  public restoreFromBundle(bundle: Bundle): void {
    this.pos = bundle.getInt(Plant.POS)
  }

  public storeInBundle(bundle: Bundle): void {
    bundle.put(Plant.POS, this.pos)
  }

  public desc(): string | null {
    return null
  }
}

/**
 * A seed of some plant. Thrown or planted it couches into the plant itself;
 * in the alchemy pot it brews into that plant's potion.
 *
 * Upstream this is `Plant.Seed`, a static nested class, so it does appear in
 * saves -- each subclass registers under its Java `Outer$Seed` name.
 */
export class Seed extends Item {
  public static readonly AC_PLANT = 'PLANT'

  private static get TXT_INFO(): string {
    return text('plants.Plant.Seed.TXT_INFO')
  }

  private static readonly TIME_TO_PLANT = 1

  protected plantClass: NoArgType<Plant> = Plant
  public plantName = ''

  public alchemyClass: Type<Item> | null = null

  constructor() {
    super()
    this.useDef('plants.Plant.Seed')

    this.defaultAction = Item.AC_THROW
  }

  public override actions(hero: Hero): string[] {
    const actions = super.actions(hero)
    actions.push(Seed.AC_PLANT)
    return actions
  }

  protected override onThrow(cell: number): void {
    if (Dungeon.level.map[cell] === Terrain.ALCHEMY || Level.pit[cell]) {
      super.onThrow(cell)
    } else {
      Dungeon.level.plant(this, cell)
    }
  }

  public override execute(hero: Hero, action: string = this.defaultAction): void {
    if (action === Seed.AC_PLANT) {
      hero.spend(Seed.TIME_TO_PLANT)
      hero.busy()
      ;(this.detach(hero.belongings.backpack) as Seed | null)?.onThrow(hero.pos)

      hero.sprite?.operate(hero.pos)
    } else {
      super.execute(hero, action)
    }
  }

  public couch(pos: number): Plant {
    if (Dungeon.visible[pos]) {
      Sample.INSTANCE.play(Assets.SND_PLANT)
    }
    const plant = new this.plantClass()
    plant.pos = pos
    return plant
  }

  public override isUpgradable(): boolean {
    return false
  }

  public override isIdentified(): boolean {
    return true
  }

  public override price(): number {
    return 10 * this.getQuantity()
  }

  public override info(): string {
    return Utils.format(Seed.TXT_INFO, Utils.indefinite(this.plantName), this.desc())
  }
}

// Level reaches these through `late`: Seed extends Item, and Item's own
// import path runs through Level, so a direct import would have Seed
// extending an Item that is still being defined. Same hazard as the dew pair.
bindLate('Plant', Plant)
bindLate('Seed', Seed)

registerClass('com.watabou.pixeldungeon.plants.Plant', Plant)

// The seed pouch reaches Plant.Seed through `late`; see late.ts.
bindLate('PlantSeed', Seed)

// Named in content data (a loot category's parent).
registerType('com.watabou.pixeldungeon.plants.Plant$Seed', Seed)
