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
import type { Type } from '@/java/lang'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { AlphaTweener } from '@/watabou/noosa/tweeners/AlphaTweener'
import { Random } from '@/watabou/utils/Random'
import { Bundle } from '@/watabou/utils/Bundle'
import { Assets } from '@/pixeldungeon/Assets'
import { Challenges } from '@/pixeldungeon/Challenges'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Journal } from '@/pixeldungeon/Journal'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Paralysis } from '@/pixeldungeon/actors/buffs/Paralysis'
import { Roots } from '@/pixeldungeon/actors/buffs/Roots'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { ShadowParticle } from '@/pixeldungeon/effects/particles/ShadowParticle'
import { Generator } from '@/pixeldungeon/items/Generator'
import { ClothArmor } from '@/pixeldungeon/items/armor/ClothArmor'
import type { Armor } from '@/pixeldungeon/items/armor/Armor'
import type { Weapon } from '@/pixeldungeon/items/weapon/Weapon'
import type { Level } from '@/pixeldungeon/levels/Level'
import { bindLate, late } from '@/pixeldungeon/late'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { GhostSprite } from '@/pixeldungeon/sprites/GhostSprite'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { WndQuest } from '@/pixeldungeon/windows/WndQuest'
import { WndSadGhost } from '@/pixeldungeon/windows/WndSadGhost'
import type { Char } from '../../Char'
import type { Mob } from '../Mob'
import { NPC } from './NPC'

/**
 * The sad ghost of the sewers: a dead adventurer who cannot rest until one of
 * three wrongs is put right, rolled when he appears.
 *
 * He cannot be hurt, cannot be buffed, and drifts at half speed.
 */
export class Ghost extends NPC {
  constructor() {
    super()

    this.name = 'sad ghost'
    this.spriteClass = GhostSprite

    this.flying = true
    this.state = this.WANDERING

    Sample.INSTANCE.load(Assets.SND_GHOST)
  }

  public override defenseSkill(_enemy: Char): number {
    return 1000
  }

  public override defenseVerb(): string {
    return 'evaded'
  }

  public override speed(): number {
    return 0.5
  }

  protected override chooseEnemy(): Char | null {
    return null
  }

  /** Nothing can hurt him. */
  public override damage(_dmg: number, _src: unknown): void {}

  /** Nothing can take hold of him either. */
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
    Sample.INSTANCE.play(Assets.SND_GHOST)

    Quest.handler()?.interact(this)
  }

  public override description(): string {
    return 'The ghost is barely visible. It looks like a shapeless spot of faint light with a sorrowful face.'
  }

  private static immunitySet: Set<Type> | null = null

  public override immunities(): Set<Type> {
    if (Ghost.immunitySet === null) {
      Ghost.immunitySet = new Set<Type>([Paralysis, Roots])
    }
    return Ghost.immunitySet
  }

  /** One mob fades out where it stood while another fades in in its place. */
  public static replace(a: Mob, b: Mob): void {
    const FADE_TIME = 0.5

    a.destroy()

    const aSprite = a.sprite
    if (aSprite !== null) {
      aSprite.parent?.add(
        new (class extends AlphaTweener {
          protected override onComplete(): void {
            aSprite.killAndErase()
            this.parent?.erase(this)
          }
        })(aSprite, 0, FADE_TIME),
      )
    }

    b.pos = a.pos
    GameScene.addMob(b)

    const bSprite = b.sprite
    if (bSprite !== null) {
      bSprite.flipHorizontal = aSprite?.flipHorizontal ?? false
      bSprite.setAlpha(0)
      bSprite.parent?.add(new AlphaTweener(bSprite, 1, FADE_TIME))
    }
  }

  /**
   * The quest's whole state is static, upstream as here: one ghost per game.
   * A getter, because the Quest class is declared below this one.
   */
  public static get Quest(): typeof Quest {
    return Quest
  }
}

/** Upstream `Ghost.Quest.Type`. ILLEGAL is the placeholder an old save maps from. */
type QuestType = 'ILLEGAL' | 'ROSE' | 'RAT' | 'CURSE'
const QUEST_TYPES = ['ILLEGAL', 'ROSE', 'RAT', 'CURSE'] as const

const NODE = 'sadGhost'
const SPAWNED = 'spawned'
const TYPE = 'type'
const ALTERNATIVE = 'alternative'
const LEFT2KILL = 'left2kill'
const GIVEN = 'given'
const PROCESSED = 'processed'
const DEPTH = 'depth'
const WEAPON = 'weapon'
const ARMOR = 'armor'

/** Upstream `Ghost.Quest`. */
class Quest {
  private constructor() {}

  private static type: QuestType = 'ILLEGAL'
  private static spawned = false
  private static given = false
  private static processed = false
  private static depth = 0
  private static left2kill = 0

  public static weapon: Weapon | null = null
  public static armor: Armor | null = null

  /** Upstream hangs the handler off the enum; here the type picks it. */
  public static handler(): QuestHandler | null {
    switch (Quest.type) {
      case 'ROSE':
        return roseQuest
      case 'RAT':
        return ratQuest
      case 'CURSE':
        return curseQuest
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
    Quest.weapon = null
    Quest.armor = null
  }

  public static storeInBundle(bundle: Bundle): void {
    const node = new Bundle()

    node.put(SPAWNED, Quest.spawned)

    if (Quest.spawned) {
      node.put(TYPE, Quest.type)
      if (Quest.type === 'ROSE') {
        node.put(LEFT2KILL, Quest.left2kill)
      }
      node.put(GIVEN, Quest.given)
      node.put(DEPTH, Quest.depth)
      node.put(PROCESSED, Quest.processed)
      node.put(WEAPON, Quest.weapon)
      node.put(ARMOR, Quest.armor)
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
    // A save from before the curse quest existed stored a boolean instead.
    if (Quest.type === 'ILLEGAL') {
      Quest.type = node.getBoolean(ALTERNATIVE) ? 'RAT' : 'ROSE'
    }

    if (Quest.type === 'ROSE') {
      Quest.left2kill = node.getInt(LEFT2KILL)
    }

    Quest.given = node.getBoolean(GIVEN)
    Quest.depth = node.getInt(DEPTH)
    Quest.processed = node.getBoolean(PROCESSED)
    Quest.weapon = node.get(WEAPON) as Weapon | null
    Quest.armor = node.get(ARMOR) as Armor | null
  }

  /**
   * Puts the ghost on a sewer floor -- likelier the deeper it is, and never on
   * the first -- and rolls both his quest and his reward.
   */
  public static spawn(level: Level): void {
    if (Quest.spawned || Dungeon.depth <= 1 || Random.Int(5 - Dungeon.depth) !== 0) {
      return
    }

    const ghost = new Ghost()
    do {
      ghost.pos = level.randomRespawnCell()
    } while (ghost.pos === -1)
    level.mobs.add(ghost)
    Actor.occupyCell(ghost)

    Quest.spawned = true

    switch (Random.Int(3)) {
      case 0:
        Quest.type = 'ROSE'
        Quest.left2kill = 8
        break
      case 1:
        Quest.type = 'RAT'
        break
      case 2:
        Quest.type = 'CURSE'
        break
    }

    Quest.given = false
    Quest.processed = false
    Quest.depth = Dungeon.depth

    // The weapon is the best of four melee rolls.
    for (let i = 0; i < 4; i++) {
      // MISSILES: upstream rerolls while the roll is a MissileWeapon. The
      // missiles package is not ported, so Generator cannot produce one yet;
      // add the reroll back when it lands.
      const another = Generator.random('WEAPON') as Weapon
      if (Quest.weapon === null || another.getLevel() > Quest.weapon.getLevel()) {
        Quest.weapon = another
      }
    }

    // The armour is the best of four -- unless armour is challenged away.
    if (Dungeon.isChallenged(Challenges.NO_ARMOR)) {
      Quest.armor = new ClothArmor().degrade() as Armor
    } else {
      let armor = Generator.random('ARMOR') as Armor
      for (let i = 0; i < 3; i++) {
        const another = Generator.random('ARMOR') as Armor
        if (another.getLevel() > armor.getLevel()) {
          armor = another
        }
      }
      Quest.armor = armor
    }

    Quest.weapon?.identify()
    Quest.armor?.identify()
  }

  /** Called as each sewer mob dies: the rose and the rat both hang on it. */
  public static processSewersKill(pos: number): void {
    if (!Quest.spawned || !Quest.given || Quest.processed || Quest.depth !== Dungeon.depth) {
      return
    }

    switch (Quest.type) {
      case 'ROSE':
        // The rose drops from one of the next few kills, never on a schedule.
        if (Random.Int(Quest.left2kill) === 0) {
          Dungeon.level.drop(new late.DriedRose(), pos).sprite?.drop()
          Quest.processed = true
        } else {
          Quest.left2kill--
        }
        break

      case 'RAT': {
        const rat = new late.FetidRat()
        rat.pos = Dungeon.level.randomRespawnCell()
        if (rat.pos !== -1) {
          GameScene.addMob(rat)
          Quest.processed = true
        }
        break
      }

      default:
    }
  }

  public static complete(): void {
    Quest.weapon = null
    Quest.armor = null

    Journal.remove('GHOST')
  }
}

/** Upstream `Ghost.QuestHandler`. */
abstract class QuestHandler {
  public abstract interact(ghost: Ghost): void

  /** After speaking, the ghost drifts off to somewhere else on the floor. */
  protected relocate(ghost: Ghost): void {
    let newPos = -1
    for (let i = 0; i < 10; i++) {
      newPos = Dungeon.level.randomRespawnCell()
      if (newPos !== -1) {
        break
      }
    }

    if (newPos === -1) {
      return
    }

    Actor.freeCell(ghost.pos)
    CellEmitter.get(ghost.pos)?.start(Speck.factory(Speck.LIGHT), 0.2, 3)

    ghost.pos = newPos

    ghost.sprite?.place(ghost.pos)
    if (ghost.sprite !== null) {
      ghost.sprite.visible = Dungeon.visible[ghost.pos]
    }
  }
}

const TXT_ROSE1 =
  "Hello adventurer... Once I was like you - strong and confident... And now I'm dead... " +
  "But I can't leave this place... Not until I have my _dried rose_... It's very important " +
  'to me... Some monster stole it from my body...'
const TXT_ROSE2 = 'Please... Help me... _Find the rose_...'
const TXT_ROSE3 =
  'Yes! Yes!!! This is it! Please give it to me! And you can take one of these items, ' +
  'maybe they will be useful to you in your journey...'

const roseQuest = new (class extends QuestHandler {
  public interact(ghost: Ghost): void {
    if (!Quest.isGiven()) {
      GameScene.show(new WndQuest(ghost, TXT_ROSE1))
      Quest.setGiven()
      Journal.add('GHOST')
      return
    }

    const item = Dungeon.hero?.belongings.getItem(late.DriedRose) ?? null
    if (item !== null) {
      GameScene.show(new WndSadGhost(ghost, item, TXT_ROSE3))
    } else {
      GameScene.show(new WndQuest(ghost, TXT_ROSE2))
      this.relocate(ghost)
    }
  }
})()

const TXT_RAT1 =
  "Hello adventurer... Once I was like you - strong and confident... And now I'm dead... " +
  "But I can't leave this place... Not until I have my revenge... Slay the _fetid rat_, " +
  'that has taken my life...'
const TXT_RAT2 = 'Please... Help me... _Slay the abomination_...'
const TXT_RAT3 =
  'Yes! The ugly creature is slain and I can finally rest... Please take one of these items, ' +
  'maybe they will be useful to you in your journey...'

const ratQuest = new (class extends QuestHandler {
  public interact(ghost: Ghost): void {
    if (!Quest.isGiven()) {
      GameScene.show(new WndQuest(ghost, TXT_RAT1))
      Quest.setGiven()
      Journal.add('GHOST')
      return
    }

    const item = Dungeon.hero?.belongings.getItem(late.RatSkull) ?? null
    if (item !== null) {
      GameScene.show(new WndSadGhost(ghost, item, TXT_RAT3))
    } else {
      GameScene.show(new WndQuest(ghost, TXT_RAT2))
      this.relocate(ghost)
    }
  }
})()

const TXT_CURSE1 =
  "Hello adventurer... Once I was like you - strong and confident... And now I'm dead... " +
  "But I can't leave this place, as I am bound by a horrid curse... Please... Help me... " +
  '_Destroy the curse_...'
const TXT_CURSE2 =
  'Thank you, %s! The curse is broken and I can finally rest... Please take one of these items, ' +
  'maybe they will be useful to you in your journey...'
const TXT_YES = 'Yes, I will do it for you'
const TXT_NO = "No, I can't help you"

const curseQuest = new (class extends QuestHandler {
  public interact(ghost: Ghost): void {
    const hero = Dungeon.hero
    if (hero === null) {
      return
    }

    if (Quest.isGiven()) {
      GameScene.show(new WndSadGhost(ghost, null, Utils.format(TXT_CURSE2, hero.className())))
      return
    }

    const handler = this
    GameScene.show(
      new (class extends WndQuest {
        protected override onSelect(index: number): void {
          if (index !== 0) {
            handler.relocate(ghost)
            return
          }

          // Accepting turns the ghost into the curse itself, to be fought.
          Quest.setGiven()

          const d = new late.CursePersonification()
          Ghost.replace(ghost, d)
          d.sprite?.emitter()?.burst(ShadowParticle.CURSE, 5)
          Sample.INSTANCE.play(Assets.SND_GHOST)

          hero.next()
        }
      })(ghost, TXT_CURSE1, TXT_YES, TXT_NO),
    )

    Journal.add('GHOST')
  }
})()

registerClass('com.watabou.pixeldungeon.actors.mobs.npcs.Ghost', Ghost)
bindLate('Ghost', Ghost)
