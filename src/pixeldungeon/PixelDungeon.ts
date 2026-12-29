/*
 * Pixel Dungeon
 * Copyright (C) 2012-2015 Oleg Dolya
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
import type { NoArgType } from '@/java/lang'
import { Bundle } from '@/watabou/utils/Bundle'
import { Game } from '@/watabou/noosa/Game'
import { late } from '@/pixeldungeon/late'
import { Music } from '@/watabou/noosa/audio/Music'
import { Sample } from '@/watabou/noosa/audio/Sample'
import type { Scene } from '@/watabou/noosa/Scene'
import { Assets } from './Assets'
import { Preferences } from './Preferences'

/**
 * The game's `Game` subclass. The preference accessors are ported in full, since
 * the scenes read them. It also registers the Bundle aliases for classes
 * renamed across versions. The first scene is passed in (main.ts passes
 * TitleScene, as upstream starts on).
 */
/**
 * Upstream's `Bundle.addAlias` calls, by registered name: the old name a save
 * may carry, mapped to the class that now answers to it.
 */
export const ALIASES: readonly (readonly [string, string])[] = [
  [
    'com.watabou.pixeldungeon.items.scrolls.ScrollOfUpgrade',
    'com.watabou.pixeldungeon.items.scrolls.ScrollOfEnhancement',
  ],
  ['com.watabou.pixeldungeon.actors.blobs.WaterOfHealth', 'com.watabou.pixeldungeon.actors.blobs.Light'],
  [
    'com.watabou.pixeldungeon.items.rings.RingOfMending',
    'com.watabou.pixeldungeon.items.rings.RingOfRejuvenation',
  ],
  [
    'com.watabou.pixeldungeon.items.wands.WandOfReach',
    'com.watabou.pixeldungeon.items.wands.WandOfTelekenesis',
  ],
  ['com.watabou.pixeldungeon.actors.blobs.Foliage', 'com.watabou.pixeldungeon.actors.blobs.Blooming'],
  ['com.watabou.pixeldungeon.actors.buffs.Shadows', 'com.watabou.pixeldungeon.actors.buffs.Rejuvenation'],
  [
    'com.watabou.pixeldungeon.items.scrolls.ScrollOfPsionicBlast',
    'com.watabou.pixeldungeon.items.scrolls.ScrollOfNuclearBlast',
  ],
  ['com.watabou.pixeldungeon.actors.hero.Hero', 'com.watabou.pixeldungeon.actors.Hero'],
  ['com.watabou.pixeldungeon.actors.mobs.npcs.Shopkeeper', 'com.watabou.pixeldungeon.actors.mobs.Shopkeeper'],
  ['com.watabou.pixeldungeon.items.quest.DriedRose', 'com.watabou.pixeldungeon.items.DriedRose'],
  [
    'com.watabou.pixeldungeon.actors.mobs.npcs.MirrorImage',
    'com.watabou.pixeldungeon.items.scrolls.ScrollOfMirrorImage$MirrorImage',
  ],
  [
    'com.watabou.pixeldungeon.items.rings.RingOfElements',
    'com.watabou.pixeldungeon.items.rings.RingOfCleansing',
  ],
  [
    'com.watabou.pixeldungeon.items.rings.RingOfElements',
    'com.watabou.pixeldungeon.items.rings.RingOfResistance',
  ],
  [
    'com.watabou.pixeldungeon.items.weapon.missiles.Boomerang',
    'com.watabou.pixeldungeon.items.weapon.missiles.RangersBoomerang',
  ],
  ['com.watabou.pixeldungeon.items.rings.RingOfPower', 'com.watabou.pixeldungeon.items.rings.RingOfEnergy'],
  ['com.watabou.pixeldungeon.plants.Dreamweed', 'com.watabou.pixeldungeon.plants.Blindweed'],
  ['com.watabou.pixeldungeon.plants.Dreamweed$Seed', 'com.watabou.pixeldungeon.plants.Blindweed$Seed'],
  [
    'com.watabou.pixeldungeon.items.weapon.enchantments.Shock',
    'com.watabou.pixeldungeon.items.weapon.enchantments.Piercing',
  ],
  [
    'com.watabou.pixeldungeon.items.weapon.enchantments.Shock',
    'com.watabou.pixeldungeon.items.weapon.enchantments.Swing',
  ],
  [
    'com.watabou.pixeldungeon.items.scrolls.ScrollOfEnchantment',
    'com.watabou.pixeldungeon.items.scrolls.ScrollOfWeaponUpgrade',
  ],
  ['com.watabou.pixeldungeon.items.scrolls.ScrollOfEnchantment', 'com.watabou.pixeldungeon.items.Stylus'],
  [
    'com.watabou.pixeldungeon.actors.mobs.FetidRat',
    'com.watabou.pixeldungeon.actors.mobs.npcs.Ghost$FetidRat',
  ],
  [
    'com.watabou.pixeldungeon.plants.Rotberry',
    'com.watabou.pixeldungeon.actors.mobs.npcs.Wandmaker$Rotberry',
  ],
  [
    'com.watabou.pixeldungeon.plants.Rotberry$Seed',
    'com.watabou.pixeldungeon.actors.mobs.npcs.Wandmaker$Rotberry$Seed',
  ],
  [
    'com.watabou.pixeldungeon.items.wands.WandOfReach',
    'com.watabou.pixeldungeon.items.wands.WandOfTelekinesis',
  ],
]

export class PixelDungeon extends Game {
  constructor(sceneClass: NoArgType<Scene>) {
    super(sceneClass)

    // Saves from older versions name classes since renamed or moved.
    for (const [className, alias] of ALIASES) {
      Bundle.addAliasFor(className, alias)
    }
  }

  /** Upstream `onCreate`: apply the audio preferences once the game exists. */
  public override start(canvas: HTMLCanvasElement): void {
    super.start(canvas)

    Music.INSTANCE.enable(PixelDungeon.music())
    Sample.INSTANCE.enable(PixelDungeon.soundFx())

    Sample.INSTANCE.load(
      Assets.SND_CLICK,
      Assets.SND_BADGE,
      Assets.SND_GOLD,

      Assets.SND_DESCEND,
      Assets.SND_STEP,
      Assets.SND_WATER,
      Assets.SND_OPEN,
      Assets.SND_UNLOCK,
      Assets.SND_ITEM,
      Assets.SND_DEWDROP,
      Assets.SND_HIT,
      Assets.SND_MISS,
      Assets.SND_EAT,
      Assets.SND_READ,
      Assets.SND_LULLABY,
      Assets.SND_DRINK,
      Assets.SND_SHATTER,
      Assets.SND_ZAP,
      Assets.SND_LIGHTNING,
      Assets.SND_LEVELUP,
      Assets.SND_DEATH,
      Assets.SND_CHALLENGE,
      Assets.SND_CURSED,
      Assets.SND_EVOKE,
      Assets.SND_TRAP,
      Assets.SND_TOMB,
      Assets.SND_ALERT,
      Assets.SND_MELD,
      Assets.SND_BOSS,
      Assets.SND_BLAST,
      Assets.SND_PLANT,
      Assets.SND_RAY,
      Assets.SND_BEACON,
      Assets.SND_TELEPORT,
      Assets.SND_CHARMS,
      Assets.SND_MASTERY,
      Assets.SND_PUFF,
      Assets.SND_ROCKS,
      Assets.SND_BURNING,
      Assets.SND_FALLING,
      Assets.SND_GHOST,
      Assets.SND_SECRET,
      Assets.SND_BONES,
      Assets.SND_BEE,
      Assets.SND_DEGRADE,
      Assets.SND_MIMIC,
    )
  }

  /*
   * ---> Preferences
   */

  /** Upstream sets the Android orientation here; a browser window decides that itself. */
  /**
   * Switch scene without the fade, so the arches carry straight across.
   *
   * PixelScene comes through `late`: it imports PixelDungeon for the display
   * settings, so importing it back here is a plain two-way cycle -- and this
   * module sits low enough that the cycle takes Buff down with it.
   */
  public static switchNoFade(c: NoArgType<Scene>): void {
    late.PixelScene.noFade = true
    Game.switchScene(c)
  }

  public static setLandscape(value: boolean): void {
    Preferences.INSTANCE.putBoolean(Preferences.KEY_LANDSCAPE, value)
  }

  public static landscape(): boolean {
    return Game.width > Game.height
  }

  /**
   * Upstream's immersive mode, on the web: fullscreen. The preference is kept
   * as upstream keeps it, but a browser will not enter fullscreen without a
   * click, so `immersed` reports the page as it actually is.
   */
  public static immerse(value: boolean): void {
    Preferences.INSTANCE.putBoolean(Preferences.KEY_IMMERSIVE, value)
    Game.setFullscreen(value)
  }

  public static immersed(): boolean {
    return Game.isFullscreen()
  }

  public static setScaleUp(value: boolean): void {
    Preferences.INSTANCE.putBoolean(Preferences.KEY_SCALE_UP, value)
    // Rebuilt from the title, at the new scale. The scenes import this class,
    // so they come through `late`.
    Game.switchScene(late.TitleScene)
  }

  public static scaleUp(): boolean {
    return Preferences.INSTANCE.getBoolean(Preferences.KEY_SCALE_UP, true)
  }

  public static setZoom(value: number): void {
    Preferences.INSTANCE.putInt(Preferences.KEY_ZOOM, value)
  }

  public static zoom(): number {
    return Preferences.INSTANCE.getInt(Preferences.KEY_ZOOM, 0)
  }

  public static setMusic(value: boolean): void {
    Music.INSTANCE.enable(value)
    Preferences.INSTANCE.putBoolean(Preferences.KEY_MUSIC, value)
  }

  public static music(): boolean {
    return Preferences.INSTANCE.getBoolean(Preferences.KEY_MUSIC, true)
  }

  public static setSoundFx(value: boolean): void {
    Sample.INSTANCE.enable(value)
    Preferences.INSTANCE.putBoolean(Preferences.KEY_SOUND_FX, value)
  }

  public static soundFx(): boolean {
    return Preferences.INSTANCE.getBoolean(Preferences.KEY_SOUND_FX, true)
  }

  /** Also lights a game in progress at once: GameScene.scene is set only while it is showing. */
  public static setBrightness(value: boolean): void {
    Preferences.INSTANCE.putBoolean(Preferences.KEY_BRIGHTNESS, value)
    late.GameScene.scene?.brightness(value)
  }

  public static brightness(): boolean {
    return Preferences.INSTANCE.getBoolean(Preferences.KEY_BRIGHTNESS, false)
  }

  public static setDonated(value: string): void {
    Preferences.INSTANCE.putString(Preferences.KEY_DONATED, value)
  }

  public static donated(): string {
    return Preferences.INSTANCE.getString(Preferences.KEY_DONATED, '')
  }

  public static setLastClass(value: number): void {
    Preferences.INSTANCE.putInt(Preferences.KEY_LAST_CLASS, value)
  }

  public static lastClass(): number {
    return Preferences.INSTANCE.getInt(Preferences.KEY_LAST_CLASS, 0)
  }

  public static setChallenges(value: number): void {
    Preferences.INSTANCE.putInt(Preferences.KEY_CHALLENGES, value)
  }

  public static challenges(): number {
    return Preferences.INSTANCE.getInt(Preferences.KEY_CHALLENGES, 0)
  }

  public static setIntro(value: boolean): void {
    Preferences.INSTANCE.putBoolean(Preferences.KEY_INTRO, value)
  }

  public static intro(): boolean {
    return Preferences.INSTANCE.getBoolean(Preferences.KEY_INTRO, true)
  }

  /*
   * <--- Preferences
   */

  public static reportException(tr: unknown): void {
    console.error('PD', tr)
  }
}
