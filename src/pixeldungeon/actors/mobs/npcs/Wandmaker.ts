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
import type { Heap } from '@/pixeldungeon/items/Heap'
import type { Item } from '@/pixeldungeon/items/Item'
import { CorpseDust } from '@/pixeldungeon/items/quest/CorpseDust'
import { PhantomFish } from '@/pixeldungeon/items/quest/PhantomFish'
import type { Wand } from '@/pixeldungeon/items/wands/Wand'
import { WandOfAmok } from '@/pixeldungeon/items/wands/WandOfAmok'
import { WandOfAvalanche } from '@/pixeldungeon/items/wands/WandOfAvalanche'
import { WandOfBlink } from '@/pixeldungeon/items/wands/WandOfBlink'
import { WandOfDisintegration } from '@/pixeldungeon/items/wands/WandOfDisintegration'
import { WandOfFirebolt } from '@/pixeldungeon/items/wands/WandOfFirebolt'
import { WandOfLightning } from '@/pixeldungeon/items/wands/WandOfLightning'
import { WandOfPoison } from '@/pixeldungeon/items/wands/WandOfPoison'
import { WandOfReach } from '@/pixeldungeon/items/wands/WandOfReach'
import { WandOfRegrowth } from '@/pixeldungeon/items/wands/WandOfRegrowth'
import { WandOfSlowness } from '@/pixeldungeon/items/wands/WandOfSlowness'
import { Level } from '@/pixeldungeon/levels/Level'
import type { Room } from '@/pixeldungeon/levels/Room'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { bindLate } from '@/pixeldungeon/late'
import { Seed as RotberrySeed } from '@/pixeldungeon/plants/Rotberry'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { WandmakerSprite } from '@/pixeldungeon/sprites/WandmakerSprite'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { WndQuest } from '@/pixeldungeon/windows/WndQuest'
import { WndWandmaker } from '@/pixeldungeon/windows/WndWandmaker'
import type { Char } from '../../Char'
import { NPC } from './NPC'

/**
 * The old wandmaker of the prison, lost on his way to a rare ingredient. He
 * pays for it with one of two wands, rolled when he appears.
 *
 * A magic shield makes him untouchable, and he kicks anything dropped on his
 * cell away.
 */
export class Wandmaker extends NPC {
  constructor() {
    super()

    this.name = 'old wandmaker'
    this.spriteClass = WandmakerSprite
  }

  public override act(): boolean {
    this.throwItem()
    return super.act()
  }

  public override defenseSkill(_enemy: Char): number {
    return 1000
  }

  public override defenseVerb(): string {
    return 'absorbed'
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
    Quest.handler()?.interact(this)
  }

  /** Says something in a quest window, filling in any `%s`. */
  public tell(format: string, ...args: unknown[]): void {
    GameScene.show(new WndQuest(this, Utils.format(format, ...args)))
  }

  public override description(): string {
    return (
      'This old but hale gentleman wears a slightly confused ' +
      'expression. He is protected by a magic shield.'
    )
  }

  /** Static, as upstream: one wandmaker per game. A getter, as Quest is below. */
  public static get Quest(): typeof Quest {
    return Quest
  }
}

/** Upstream `Wandmaker.Quest.Type`. ILLEGAL is the placeholder an old save maps from. */
type QuestType = 'ILLEGAL' | 'BERRY' | 'DUST' | 'FISH'
const QUEST_TYPES = ['ILLEGAL', 'BERRY', 'DUST', 'FISH'] as const

const NODE = 'wandmaker'
const SPAWNED = 'spawned'
const TYPE = 'type'
const ALTERNATIVE = 'alternative'
const GIVEN = 'given'
const WAND1 = 'wand1'
const WAND2 = 'wand2'

/** Upstream `Wandmaker.Quest`. */
class Quest {
  private constructor() {}

  private static type: QuestType = 'ILLEGAL'
  private static spawned = false
  private static given = false

  /** The battle wand. */
  public static wand1: Wand | null = null
  /** The non-battle wand. */
  public static wand2: Wand | null = null

  /** Upstream hangs the handler off the enum; here the type picks it. */
  public static handler(): QuestHandler | null {
    switch (Quest.type) {
      case 'BERRY':
        return berryQuest
      case 'DUST':
        return dustQuest
      case 'FISH':
        return fishQuest
      default:
        return null
    }
  }

  public static isGiven(): boolean {
    return Quest.given
  }

  public static setGiven(): void {
    Quest.given = true
  }

  public static reset(): void {
    Quest.spawned = false

    Quest.wand1 = null
    Quest.wand2 = null
  }

  public static storeInBundle(bundle: Bundle): void {
    const node = new Bundle()

    node.put(SPAWNED, Quest.spawned)

    if (Quest.spawned) {
      node.put(TYPE, Quest.type)
      node.put(GIVEN, Quest.given)
      node.put(WAND1, Quest.wand1)
      node.put(WAND2, Quest.wand2)
    }

    bundle.put(NODE, node)
  }

  public static restoreFromBundle(bundle: Bundle): void {
    const node = bundle.getBundle(NODE)

    if (node.isNull() || !(Quest.spawned = node.getBoolean(SPAWNED))) {
      Quest.reset()
      return
    }

    Quest.type = node.getEnum(TYPE, QUEST_TYPES)
    // A save from before the fish quest existed stored a boolean instead.
    if (Quest.type === 'ILLEGAL') {
      Quest.type = node.getBoolean(ALTERNATIVE) ? 'DUST' : 'BERRY'
    }

    Quest.given = node.getBoolean(GIVEN)

    Quest.wand1 = node.get(WAND1) as Wand | null
    Quest.wand2 = node.get(WAND2) as Wand | null
  }

  /**
   * Puts the wandmaker in the prison's entrance room -- likelier the deeper it
   * is, never on the first prison floor -- and rolls his quest and his wands.
   */
  public static spawn(level: Level, room: Room): void {
    if (Quest.spawned || Dungeon.depth <= 6 || Random.Int(10 - Dungeon.depth) !== 0) {
      return
    }

    const npc = new Wandmaker()
    do {
      npc.pos = room.random()
    } while (level.map[npc.pos] === Terrain.ENTRANCE || level.map[npc.pos] === Terrain.SIGN)
    level.mobs.add(npc)
    Actor.occupyCell(npc)

    Quest.spawned = true

    switch (Random.Int(3)) {
      case 0:
        Quest.type = 'BERRY'
        break
      case 1:
        Quest.type = 'DUST'
        break
      case 2: {
        Quest.type = 'FISH'
        // A floor with too much water gives the fish too many places to hide:
        // more than a sixteenth of it, and the quest is rerolled.
        let water = 0
        for (let i = 0; i < Level.LENGTH; i++) {
          if (Level.water[i] && ++water > Level.LENGTH / 16) {
            Quest.type = Random.Int(2) === 0 ? 'BERRY' : 'DUST'
            break
          }
        }
        break
      }
    }

    Quest.given = false

    let wand1: Wand
    switch (Random.Int(5)) {
      case 0:
        wand1 = new WandOfAvalanche()
        break
      case 1:
        wand1 = new WandOfDisintegration()
        break
      case 2:
        wand1 = new WandOfFirebolt()
        break
      case 3:
        wand1 = new WandOfLightning()
        break
      default:
        wand1 = new WandOfPoison()
        break
    }
    wand1.random().upgrade()
    Quest.wand1 = wand1

    let wand2: Wand
    switch (Random.Int(5)) {
      case 0:
        wand2 = new WandOfAmok()
        break
      case 1:
        wand2 = new WandOfBlink()
        break
      case 2:
        wand2 = new WandOfRegrowth()
        break
      case 3:
        wand2 = new WandOfSlowness()
        break
      default:
        wand2 = new WandOfReach()
        break
    }
    wand2.random().upgrade()
    Quest.wand2 = wand2
  }

  public static complete(): void {
    Quest.wand1 = null
    Quest.wand2 = null

    Journal.remove('WANDMAKER')
  }
}

/** Upstream `Wandmaker.QuestHandler`. */
abstract class QuestHandler {
  protected abstract readonly txtQuest1: string
  protected abstract readonly txtQuest2: string

  public interact(wandmaker: Wandmaker): void {
    const hero = Dungeon.hero
    if (hero === null) {
      return
    }

    if (!Quest.isGiven()) {
      wandmaker.tell(this.txtQuest1)
      Quest.setGiven()
      // Only once asked is the ingredient put somewhere on the floor.
      this.placeItem()
      Journal.add('WANDMAKER')
      return
    }

    const item = this.checkItem()
    if (item !== null) {
      GameScene.show(new WndWandmaker(wandmaker, item))
    } else {
      wandmaker.tell(this.txtQuest2, hero.className())
    }
  }

  protected abstract checkItem(): Item | null
  protected abstract placeItem(): void
}

/** A cell for a fallback drop: any respawn cell with nothing already on it. */
function freeRespawnCell(): number {
  let pos = Dungeon.level.randomRespawnCell()
  while (Dungeon.level.heaps.get(pos) !== null) {
    pos = Dungeon.level.randomRespawnCell()
  }
  return pos
}

const berryQuest = new (class extends QuestHandler {
  protected readonly txtQuest1 =
    'Oh, what a pleasant surprise to meet a decent person in such place! I came here for a rare ingredient - ' +
    "a _Rotberry seed_. Being a magic user, I'm quite able to defend myself against local monsters, " +
    "but I'm getting lost in no time, it's very embarrassing. Probably you could help me? I would be " +
    'happy to pay for your service with one of my best wands.'
  protected readonly txtQuest2 = "Any luck with a _Rotberry seed_, %s? No? Don't worry, I'm not in a hurry."

  protected checkItem(): Item | null {
    return Dungeon.hero?.belongings.getItem(RotberrySeed) ?? null
  }

  /** A rotberry is planted somewhere: the seed comes from trampling it. */
  protected placeItem(): void {
    Dungeon.level.plant(new RotberrySeed(), freeRespawnCell())
  }
})()

const dustQuest = new (class extends QuestHandler {
  protected readonly txtQuest1 =
    'Oh, what a pleasant surprise to meet a decent person in such place! I came here for a rare ingredient - ' +
    '_corpse dust_. It can be gathered from skeletal remains and there is an ample number of them in the dungeon. ' +
    "Being a magic user, I'm quite able to defend myself against local monsters, but I'm getting lost in no time, " +
    "it's very embarrassing. Probably you could help me? I would be happy to pay for your service with one of my best wands."
  protected readonly txtQuest2 =
    'Any luck with _corpse dust_, %s? Bone piles are the most obvious places to look.'

  protected checkItem(): Item | null {
    return Dungeon.hero?.belongings.getItem(CorpseDust) ?? null
  }

  /** Into a bone pile the hero has not seen yet -- or a new one, if there is none. */
  protected placeItem(): void {
    const candidates: Heap[] = []
    for (const heap of Dungeon.level.heaps.values()) {
      if (heap.type === 'SKELETON' && !Dungeon.visible[heap.pos]) {
        candidates.push(heap)
      }
    }

    if (candidates.length > 0) {
      ;(Random.element(candidates) as Heap).drop(new CorpseDust())
      return
    }

    const heap = Dungeon.level.drop(new CorpseDust(), freeRespawnCell())
    heap.type = 'SKELETON'
    heap.sprite?.link()
  }
})()

const fishQuest = new (class extends QuestHandler {
  protected readonly txtQuest1 =
    'Oh, what a pleasant surprise to meet a decent person in such place! I came here for a rare ingredient: ' +
    "a _phantom fish_. You can catch it with your bare hands, but it's very hard to notice in the water. " +
    "Being a magic user, I'm quite able to defend myself against local monsters, but I'm getting lost in no time, " +
    "it's very embarrassing. Probably you could help me? I would be happy to pay for your service with one of my best wands."
  protected readonly txtQuest2 =
    'Any luck with a _phantom fish_, %s? You may want to try searching for it in one of the local pools.'

  protected checkItem(): Item | null {
    return Dungeon.hero?.belongings.getItem(PhantomFish) ?? null
  }

  /** Hidden in the water: a hundred random cells are tried for some. */
  protected placeItem(): void {
    for (let i = 0; i < 100; i++) {
      const pos = Random.Int(Level.LENGTH)
      if (Level.water[pos]) {
        const heap = Dungeon.level.drop(new PhantomFish(), pos)
        heap.type = 'HIDDEN'
        heap.sprite?.link()
        return
      }
    }

    // No water found: left in plain sight instead.
    Dungeon.level.drop(new PhantomFish(), freeRespawnCell())
  }
})()

registerClass('com.watabou.pixeldungeon.actors.mobs.npcs.Wandmaker', Wandmaker)
bindLate('Wandmaker', Wandmaker)
