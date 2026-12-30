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
import { Random } from '@/watabou/utils/Random'
import { Bundle } from '@/watabou/utils/Bundle'
import { Assets } from '@/pixeldungeon/Assets'
import { Badges } from '@/pixeldungeon/Badges'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Journal } from '@/pixeldungeon/Journal'
import type { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { EquipableItem } from '@/pixeldungeon/items/EquipableItem'
import { Item } from '@/pixeldungeon/items/Item'
import { DarkGold } from '@/pixeldungeon/items/quest/DarkGold'
import { Pickaxe } from '@/pixeldungeon/items/quest/Pickaxe'
import { ScrollOfUpgrade } from '@/pixeldungeon/items/scrolls/ScrollOfUpgrade'
import type { Room } from '@/pixeldungeon/levels/Room'
import { bindLate } from '@/pixeldungeon/late'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { WndBlacksmith } from '@/pixeldungeon/windows/WndBlacksmith'
import { WndQuest } from '@/pixeldungeon/windows/WndQuest'
import type { Char } from '../../Char'
import { NPC } from './NPC'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_GOLD_1 = (): string => text('actors.mobs.npcs.Blacksmith.TXT_GOLD_1')
const TXT_BLOOD_1 = (): string => text('actors.mobs.npcs.Blacksmith.TXT_BLOOD_1')
const TXT2 = "Are you kiddin' me? Where is my pickaxe?!"
const TXT3 = 'Dark gold ore. 15 pieces. Seriously, is it dat hard?'
const TXT4 = 'I said I need bat blood on the pickaxe. Chop chop!'
const TXT_COMPLETED = (): string => text('actors.mobs.npcs.Blacksmith.TXT_COMPLETED')
const TXT_GET_LOST = (): string => text('actors.mobs.npcs.Blacksmith.TXT_GET_LOST')
const TXT_LOOKS_BETTER = (): string => text('actors.mobs.npcs.Blacksmith.TXT_LOOKS_BETTER')

/**
 * The troll blacksmith of the caves. He hands over a pickaxe and wants either
 * fifteen pieces of dark gold or a bat's blood on its head; done, he reforges
 * two of the hero's items into one -- once.
 */
export class Blacksmith extends NPC {
  constructor() {
    super()
    this.useDef('npcs.Blacksmith')
  }

  public override act(): boolean {
    this.throwItem()
    return super.act()
  }

  public override interact(): void {
    const hero = Dungeon.hero
    if (hero === null) {
      return
    }

    this.sprite?.turnTo(this.pos, hero.pos)

    if (!Quest.given) {
      this.giveQuest(hero)
    } else if (!Quest.completed) {
      this.checkQuest(hero)
    } else if (!Quest.reforged) {
      GameScene.show(new WndBlacksmith(this, hero))
    } else {
      this.tell(TXT_GET_LOST())
    }
  }

  /**
   * The quest is taken -- and the pickaxe handed over -- only when his window
   * is closed, not when it opens.
   */
  private giveQuest(hero: Hero): void {
    GameScene.show(
      new (class extends WndQuest {
        public override onBackPressed(): void {
          super.onBackPressed()

          Quest.given = true
          Quest.completed = false

          const pick = new Pickaxe()
          if (pick.doPickUp(hero)) {
            GLog.i(Hero.TXT_YOU_NOW_HAVE, pick.getName())
          } else {
            Dungeon.level.drop(pick, hero.pos).sprite?.drop()
          }
        }
      })(this, Quest.alternative ? TXT_BLOOD_1() : TXT_GOLD_1()),
    )

    Journal.add('TROLL')
  }

  private checkQuest(hero: Hero): void {
    const pick = hero.belongings.getItem(Pickaxe)
    if (pick === null) {
      this.tell(TXT2)
      return
    }

    let gold: DarkGold | null = null
    if (Quest.alternative) {
      if (!pick.bloodStained) {
        this.tell(TXT4)
        return
      }
    } else {
      gold = hero.belongings.getItem(DarkGold)
      if (gold === null || gold.getQuantity() < 15) {
        this.tell(TXT3)
        return
      }
    }

    // Both quests take the pickaxe back; the gold quest takes the ore too.
    if (pick.isEquipped(hero)) {
      pick.doUnequip(hero, false)
    }
    pick.detach(hero.belongings.backpack)
    gold?.detachAll(hero.belongings.backpack)

    this.tell(TXT_COMPLETED())

    Quest.completed = true
    Quest.reforged = false
  }

  private tell(text: string): void {
    GameScene.show(new WndQuest(this, text))
  }

  /** Why two items cannot be reforged together, or null if they can. */
  public static verify(item1: Item, item2: Item): string | null {
    if (item1 === item2) {
      return text('actors.mobs.npcs.Blacksmith.verify')
    }

    if (item1.constructor !== item2.constructor) {
      return text('actors.mobs.npcs.Blacksmith.verify.2')
    }

    if (!item1.isIdentified() || !item2.isIdentified()) {
      return text('actors.mobs.npcs.Blacksmith.verify.3')
    }

    if (item1.cursed || item2.cursed) {
      return text('actors.mobs.npcs.Blacksmith.verify.4')
    }

    if (item1.getLevel() < 0 || item2.getLevel() < 0) {
      return text('actors.mobs.npcs.Blacksmith.verify.5')
    }

    if (!item1.isUpgradable() || !item2.isUpgradable()) {
      return text('actors.mobs.npcs.Blacksmith.verify.6')
    }

    return null
  }

  /** The better of the two goes up a level; the other is consumed. */
  public static upgrade(item1: Item, item2: Item): void {
    const hero = Dungeon.hero
    if (hero === null) {
      return
    }

    let first: Item
    let second: Item
    if (item2.getLevel() > item1.getLevel()) {
      first = item2
      second = item1
    } else {
      first = item1
      second = item2
    }

    Sample.INSTANCE.play(Assets.SND_EVOKE)
    ScrollOfUpgrade.upgrade(hero)
    Item.evoke(hero)

    if (first.isEquipped(hero)) {
      ;(first as EquipableItem).doUnequip(hero, true)
    }
    first.upgrade()
    GLog.p(TXT_LOOKS_BETTER(), first.getName())
    hero.spendAndNext(2)
    Badges.validateItemLevelAquired(first)

    if (second.isEquipped(hero)) {
      ;(second as EquipableItem).doUnequip(hero, false)
    }
    second.detachAll(hero.belongings.backpack)

    Quest.reforged = true

    Journal.remove('TROLL')
  }

  public override defenseSkill(_enemy: Char): number {
    return 1000
  }

  public override damage(_dmg: number, _src: unknown): void {}

  public override add(_buff: Buff): void {}

  public override reset(): boolean {
    return true
  }

  /** Static, as upstream: one blacksmith per game. A getter, as Quest is below. */
  public static get Quest(): typeof Quest {
    return Quest
  }
}

const NODE = 'blacksmith'
const SPAWNED = 'spawned'
const ALTERNATIVE = 'alternative'
const GIVEN = 'given'
const COMPLETED = 'completed'
const REFORGED = 'reforged'

/**
 * Upstream `Blacksmith.Quest`. Its fields are private upstream and reached by
 * the enclosing class; here they are public, since a module-level class has no
 * enclosing one to share them with.
 */
class Quest {
  private constructor() {}

  public static spawned = false
  /** The blood quest rather than the gold one. */
  public static alternative = false
  public static given = false
  public static completed = false
  public static reforged = false

  public static reset(): void {
    Quest.spawned = false
    Quest.given = false
    Quest.completed = false
    Quest.reforged = false
  }

  public static storeInBundle(bundle: Bundle): void {
    const node = new Bundle()

    node.put(SPAWNED, Quest.spawned)

    if (Quest.spawned) {
      node.put(ALTERNATIVE, Quest.alternative)
      node.put(GIVEN, Quest.given)
      node.put(COMPLETED, Quest.completed)
      node.put(REFORGED, Quest.reforged)
    }

    bundle.put(NODE, node)
  }

  public static restoreFromBundle(bundle: Bundle): void {
    const node = bundle.getBundle(NODE)

    if (node.isNull() || !(Quest.spawned = node.getBoolean(SPAWNED))) {
      Quest.reset()
      return
    }

    Quest.alternative = node.getBoolean(ALTERNATIVE)
    Quest.given = node.getBoolean(GIVEN)
    Quest.completed = node.getBoolean(COMPLETED)
    Quest.reforged = node.getBoolean(REFORGED)
  }

  /**
   * Claims the first standard room large enough for a forge -- likelier the
   * deeper the floor, never on the first of the caves. BlacksmithPainter then
   * puts the troll in it.
   */
  public static spawn(rooms: Iterable<Room>): void {
    if (Quest.spawned || Dungeon.depth <= 11 || Random.Int(15 - Dungeon.depth) !== 0) {
      return
    }

    for (const r of rooms) {
      if (r.type === 'STANDARD' && r.width() > 4 && r.height() > 4) {
        r.type = 'BLACKSMITH'

        Quest.spawned = true
        Quest.alternative = Random.Int(2) === 0
        Quest.given = false

        break
      }
    }
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.npcs.Blacksmith', Blacksmith)
bindLate('Blacksmith', Blacksmith)
