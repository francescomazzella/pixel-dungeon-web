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
import { Bundle } from '@/watabou/utils/Bundle'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Journal } from '@/pixeldungeon/Journal'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Generator } from '@/pixeldungeon/items/Generator'
import { DwarfToken } from '@/pixeldungeon/items/quest/DwarfToken'
import type { Ring } from '@/pixeldungeon/items/rings/Ring'
import type { Level } from '@/pixeldungeon/levels/Level'
import type { Room } from '@/pixeldungeon/levels/Room'
import { bindLate } from '@/pixeldungeon/late'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { ImpSprite } from '@/pixeldungeon/sprites/ImpSprite'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { WndImp } from '@/pixeldungeon/windows/WndImp'
import { WndQuest } from '@/pixeldungeon/windows/WndQuest'
import type { Char } from '../../Char'
import { Golem } from '../Golem'
import type { Mob } from '../Mob'
import { Monk } from '../Monk'
import { NPC } from './NPC'

const TXT_GOLEMS1 =
  'Are you an adventurer? I love adventurers! You can always rely on them ' +
  'if something needs to be killed. Am I right? For a bounty, of course ;)\n' +
  "In my case this is _golems_ who need to be killed. You see, I'm going to start a " +
  'little business here, but these stupid golems are bad for business! ' +
  "It's very hard to negotiate with wandering lumps of granite, damn them! " +
  "So please, kill... let's say _6 of them_ and a reward is yours."
const TXT_MONKS1 =
  'Are you an adventurer? I love adventurers! You can always rely on them ' +
  'if something needs to be killed. Am I right? For a bounty, of course ;)\n' +
  "In my case this is _monks_ who need to be killed. You see, I'm going to start a " +
  "little business here, but these lunatics don't buy anything themselves and " +
  'will scare away other customers. ' +
  "So please, kill... let's say _8 of them_ and a reward is yours."
const TXT_GOLEMS2 = 'How is your golem safari going?'
const TXT_MONKS2 =
  'Oh, you are still alive! I knew that your kung-fu is stronger ;) ' +
  "Just don't forget to grab these monks' tokens."
const TXT_CYA = 'See you, %s!'
const TXT_HEY = 'Psst, %s!'

/**
 * The ambitious imp of the city, who wants either golems or monks cleared out
 * before he opens his shop below. He pays in tokens -- with a ring.
 */
export class Imp extends NPC {
  private seenBefore = false

  constructor() {
    super()

    this.name = 'ambitious imp'
    this.spriteClass = ImpSprite
  }

  /** Calls out to the hero each time he comes into view, until asked. */
  public override act(): boolean {
    if (!Quest.given && Dungeon.visible[this.pos]) {
      if (!this.seenBefore) {
        this.yell(Utils.format(TXT_HEY, Dungeon.hero?.className() ?? ''))
      }
      this.seenBefore = true
    } else {
      this.seenBefore = false
    }

    this.throwItem()

    return super.act()
  }

  public override defenseSkill(_enemy: Char): number {
    return 1000
  }

  public override defenseVerb(): string {
    return 'evaded'
  }

  public override damage(_dmg: number, _src: unknown): void {}

  public override add(_buff: Buff): void {}

  public override reset(): boolean {
    return true
  }

  public override interact(): void {
    const hero = Dungeon.hero
    if (hero === null) {
      return
    }

    this.sprite?.turnTo(this.pos, hero.pos)

    if (!Quest.given) {
      this.tell(Quest.alternative ? TXT_MONKS1 : TXT_GOLEMS1)
      Quest.given = true
      Quest.completed = false
      Journal.add('IMP')
      return
    }

    // Eight tokens for the monks; six will do for the golems.
    const tokens = hero.belongings.getItem(DwarfToken)
    if (tokens !== null && (tokens.getQuantity() >= 8 || (!Quest.alternative && tokens.getQuantity() >= 6))) {
      GameScene.show(new WndImp(this, tokens))
    } else {
      this.tell(Quest.alternative ? TXT_MONKS2 : TXT_GOLEMS2, hero.className())
    }
  }

  private tell(format: string, ...args: unknown[]): void {
    GameScene.show(new WndQuest(this, Utils.format(format, ...args)))
  }

  /** Paid, he leaves -- to open his shop on the floor below. */
  public flee(): void {
    this.yell(Utils.format(TXT_CYA, Dungeon.hero?.className() ?? ''))

    this.destroy()
    this.sprite?.die()
  }

  public override description(): string {
    return (
      'Imps are lesser demons. They are notable for neither their strength nor their magic talent, ' +
      'but they are quite smart and sociable. Many imps prefer to live among non-demons.'
    )
  }

  /** Static, as upstream: one imp per game. A getter, as Quest is below. */
  public static get Quest(): typeof Quest {
    return Quest
  }
}

const NODE = 'demon'
const ALTERNATIVE = 'alternative'
const SPAWNED = 'spawned'
const GIVEN = 'given'
const COMPLETED = 'completed'
const REWARD = 'reward'

/**
 * Upstream `Imp.Quest`. Its flags are private upstream and read by the
 * enclosing class; public here, as a module-level class has none.
 */
class Quest {
  private constructor() {}

  /** Monks rather than golems. */
  public static alternative = false
  public static spawned = false
  public static given = false
  public static completed = false

  public static reward: Ring | null = null

  public static reset(): void {
    Quest.spawned = false
    Quest.reward = null
  }

  public static storeInBundle(bundle: Bundle): void {
    const node = new Bundle()

    node.put(SPAWNED, Quest.spawned)

    if (Quest.spawned) {
      node.put(ALTERNATIVE, Quest.alternative)
      node.put(GIVEN, Quest.given)
      node.put(COMPLETED, Quest.completed)
      node.put(REWARD, Quest.reward)
    }

    bundle.put(NODE, node)
  }

  /**
   * Unlike the other three quests, upstream's has no `else reset()` here: a
   * save without the node leaves the quest as it was. Kept as it is.
   */
  public static restoreFromBundle(bundle: Bundle): void {
    const node = bundle.getBundle(NODE)

    if (!node.isNull() && (Quest.spawned = node.getBoolean(SPAWNED))) {
      Quest.alternative = node.getBoolean(ALTERNATIVE)
      Quest.given = node.getBoolean(GIVEN)
      Quest.completed = node.getBoolean(COMPLETED)
      Quest.reward = node.get(REWARD) as Ring | null
    }
  }

  /**
   * Puts the imp somewhere on a city floor -- likelier the deeper, never on
   * the first -- and rolls his quest and his ring. The room goes unused, as
   * upstream.
   */
  public static spawn(level: Level, _room: Room): void {
    if (Quest.spawned || Dungeon.depth <= 16 || Random.Int(20 - Dungeon.depth) !== 0) {
      return
    }

    const npc = new Imp()
    do {
      npc.pos = level.randomRespawnCell()
    } while (npc.pos === -1 || level.heaps.get(npc.pos) !== null)
    level.mobs.add(npc)
    Actor.occupyCell(npc)

    Quest.spawned = true
    Quest.alternative = Random.Int(2) === 0
    Quest.given = false

    // A ring that was not cursed, raised by two -- and then cursed, so that
    // it reads as a +2 trinket only once identified.
    let reward: Ring
    do {
      reward = Generator.random('RING') as Ring
    } while (reward.cursed)
    reward.upgradeBy(2)
    reward.cursed = true
    Quest.reward = reward
  }

  /** Called as each monk and golem dies: the quest's kind drops a token. */
  public static process(mob: Mob): void {
    if (!Quest.spawned || !Quest.given || Quest.completed) {
      return
    }

    if ((Quest.alternative && mob instanceof Monk) || (!Quest.alternative && mob instanceof Golem)) {
      Dungeon.level.drop(new DwarfToken(), mob.pos).sprite?.drop()
    }
  }

  public static complete(): void {
    Quest.reward = null
    Quest.completed = true

    Journal.remove('IMP')
  }

  public static isCompleted(): boolean {
    return Quest.completed
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.npcs.Imp', Imp)
bindLate('Imp', Imp)
