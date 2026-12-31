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
import { VisualRandom } from '@/watabou/utils/VisualRandom'
import { idiv } from '@/java/lang'
import { Camera } from '@/watabou/noosa/Camera'
import { Game } from '@/watabou/noosa/Game'
import { Group } from '@/watabou/noosa/Group'
import type { Visual } from '@/watabou/noosa/Visual'
import { SkinnedBlock } from '@/watabou/noosa/SkinnedBlock'
import { Music } from '@/watabou/noosa/audio/Music'
import { Emitter } from '@/watabou/noosa/particles/Emitter'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Blob } from '@/pixeldungeon/actors/blobs/Blob'
import type { Mob } from '@/pixeldungeon/actors/mobs/Mob'
import { BlobEmitter } from '@/pixeldungeon/effects/BlobEmitter'
import { SpellSprite } from '@/pixeldungeon/effects/SpellSprite'
import type { Heap } from '@/pixeldungeon/items/Heap'
import type { Item } from '@/pixeldungeon/items/Item'
import { ItemSprite } from '@/pixeldungeon/sprites/ItemSprite'
import { DiscardedItemSprite } from '@/pixeldungeon/sprites/DiscardedItemSprite'
import { Toast } from '@/pixeldungeon/ui/Toast'
import { BusyIndicator } from '@/pixeldungeon/ui/BusyIndicator'
import { GameLog } from '@/pixeldungeon/ui/GameLog'
import { HealthIndicator } from '@/pixeldungeon/ui/HealthIndicator'
import { StatusPane } from '@/pixeldungeon/ui/StatusPane'
import { AttackIndicator } from '@/pixeldungeon/ui/AttackIndicator'
import { QuickSlot } from '@/pixeldungeon/ui/QuickSlot'
import { Toolbar } from '@/pixeldungeon/ui/Toolbar'
import { type Key, Keys } from '@/watabou/input/Keys'
import type { Listener } from '@/watabou/utils/Signal'
import { KeyBindings } from './KeyBindings'
import { Explore } from '@/pixeldungeon/actors/hero/Explore'
import { WndMessages } from '@/pixeldungeon/windows/WndMessages'
import { Window } from '@/pixeldungeon/ui/Window'
import { WndBag, type WndBagListener, type WndBagMode } from '@/pixeldungeon/windows/WndBag'
import { Statistics } from '@/pixeldungeon/Statistics'
import { Assets } from '@/pixeldungeon/Assets'
import type { FloatingText } from '@/pixeldungeon/effects/FloatingText'
import type { Ripple } from '@/pixeldungeon/effects/Ripple'
import { Banner } from '@/pixeldungeon/ui/Banner'
import { Flare } from '@/pixeldungeon/effects/Flare'
import { BannerSprites } from '@/pixeldungeon/effects/BannerSprites'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Plant } from '@/pixeldungeon/plants/Plant'
import { PlantSprite } from '@/pixeldungeon/sprites/PlantSprite'
import { DungeonTilemap } from '@/pixeldungeon/DungeonTilemap'
import { bindLate, late } from '@/pixeldungeon/late'
import { Badges } from '@/pixeldungeon/Badges'
import {
  WndStory,
  ID_SEWERS,
  ID_PRISON,
  ID_CAVES,
  ID_METROPOLIS,
  ID_HALLS,
} from '@/pixeldungeon/windows/WndStory'
import { FogOfWar } from '@/pixeldungeon/FogOfWar'
import { Level } from '@/pixeldungeon/levels/Level'
import type { RegularLevel } from '@/pixeldungeon/levels/RegularLevel'
import { Chasm } from '@/pixeldungeon/levels/features/Chasm'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { PixelDungeon } from '@/pixeldungeon/PixelDungeon'
import { HeroSprite } from '@/pixeldungeon/sprites/HeroSprite'
import { CellSelector, type CellSelectorListener } from './CellSelector'
import { PixelScene } from './PixelScene'
import { text } from '@/pixeldungeon/content/Strings'

/**
 * The dungeon itself.
 *
 * The layer stack (water, terrain, heaps, plants, mobs, gases, effects, fog),
 * the HUD, the cell selector and its prompt, the windows, and the arrival on a
 * floor by each of the ways in.
 */
export class GameScene extends PixelScene {
  private static get TXT_WELCOME(): string {
    return text('scenes.GameScene.TXT_WELCOME')
  }

  private static get TXT_WELCOME_BACK(): string {
    return text('scenes.GameScene.TXT_WELCOME_BACK')
  }

  private static get TXT_NIGHT_MODE(): string {
    return text('scenes.GameScene.TXT_NIGHT_MODE')
  }

  private static get TXT_CHASM(): string {
    return text('scenes.GameScene.TXT_CHASM')
  }

  private static get TXT_WATER(): string {
    return text('scenes.GameScene.TXT_WATER')
  }

  private static get TXT_GRASS(): string {
    return text('scenes.GameScene.TXT_GRASS')
  }

  private static get TXT_SECRETS(): string {
    return text('scenes.GameScene.TXT_SECRETS')
  }

  public static scene: GameScene | null = null

  /** Every asset `create` reaches for, beyond the level's own tileset and water. */
  public static readonly ASSETS: readonly string[] = [...PixelScene.FONT_ASSETS]

  private water: SkinnedBlock = null as unknown as SkinnedBlock
  private tiles: DungeonTilemap = null as unknown as DungeonTilemap
  private fog: FogOfWar = null as unknown as FogOfWar
  private hero: HeroSprite = null as unknown as HeroSprite
  private log: GameLog = null as unknown as GameLog

  /** Upstream's `prompt` field: the toast naming what the cell selector wants. */
  private promptToast: Toast | null = null
  private toolbar: Toolbar = null as unknown as Toolbar

  private static cellSelector: CellSelector | null = null

  private terrain: Group = null as unknown as Group
  private ripples: Group = null as unknown as Group
  private plants: Group = null as unknown as Group
  private heaps: Group = null as unknown as Group
  private mobs: Group = null as unknown as Group
  private emitters: Group = null as unknown as Group
  private effects: Group = null as unknown as Group
  private gases: Group = null as unknown as Group
  private spells: Group = null as unknown as Group
  private statuses: Group = null as unknown as Group
  private emoicons: Group = null as unknown as Group

  public override create(): void {
    Music.INSTANCE.play(Assets.TUNE, true)
    Music.INSTANCE.volume(1)

    const hero = Dungeon.hero
    if (hero !== null) {
      // HeroClasses comes through `late`: the hero's classes reach the scenes.
      PixelDungeon.setLastClass(late.HeroClasses.ordinal(hero.heroClass))
    }

    super.create()
    Keys.event.add(this.keyBindings)
    Camera.main.setZoom(PixelScene.defaultZoom + PixelDungeon.zoom())

    GameScene.scene = this

    this.terrain = new Group()
    this.add(this.terrain)

    const waterTex = Dungeon.level.waterTex()
    if (waterTex === null) {
      throw new Error('GameScene: the current level has no water texture')
    }
    this.water = new SkinnedBlock(
      Level.WIDTH * DungeonTilemap.SIZE,
      Level.HEIGHT * DungeonTilemap.SIZE,
      waterTex,
    )
    this.terrain.add(this.water)

    this.ripples = new Group()
    this.terrain.add(this.ripples)

    this.tiles = new DungeonTilemap()
    this.terrain.add(this.tiles)

    Dungeon.level.addVisuals(this)

    this.plants = new Group()
    this.add(this.plants)

    this.heaps = new Group()
    this.add(this.heaps)

    this.emitters = new Group()
    this.effects = new Group()
    this.emoicons = new Group()

    this.mobs = new Group()
    this.add(this.mobs)

    for (const mob of Dungeon.level.mobs) {
      this.addMobSprite(mob)
      if (Statistics.amuletObtained && Dungeon.hero !== null) {
        mob.beckon(Dungeon.hero.pos)
      }
    }

    for (const heap of Dungeon.level.heaps.values()) {
      this.addHeapSprite(heap)
    }

    for (const plant of Dungeon.level.plants.values()) {
      this.addPlantSprite(plant)
    }

    this.add(this.emitters)
    this.add(this.effects)

    this.gases = new Group()
    this.add(this.gases)

    for (const blob of Dungeon.level.blobs.values()) {
      blob.emitter = null
      this.addBlobSprite(blob)
    }

    this.fog = new FogOfWar(Level.WIDTH, Level.HEIGHT)
    this.fog.updateVisibility(Dungeon.visible, Dungeon.level.visited, Dungeon.level.mapped)
    this.add(this.fog)

    this.brightness(PixelDungeon.brightness())

    this.spells = new Group()
    this.add(this.spells)

    this.statuses = new Group()
    this.add(this.statuses)

    this.add(this.emoicons)

    this.hero = new HeroSprite()
    if (Dungeon.hero !== null) {
      this.hero.place(Dungeon.hero.pos)
    }
    this.hero.updateArmor()
    this.mobs.add(this.hero)

    this.add(new HealthIndicator())

    GameScene.cellSelector = new CellSelector(this.tiles)
    this.add(GameScene.cellSelector)

    const sb = new StatusPane()
    sb.camera = PixelScene.uiCamera
    sb.setSize(PixelScene.uiCamera.width, 0)
    this.add(sb)

    this.toolbar = new Toolbar()
    this.toolbar.camera = PixelScene.uiCamera
    this.toolbar.setRect(
      0,
      PixelScene.uiCamera.height - this.toolbar.getHeight(),
      PixelScene.uiCamera.width,
      this.toolbar.getHeight(),
    )
    this.add(this.toolbar)

    const attack = new AttackIndicator()
    attack.camera = PixelScene.uiCamera
    attack.setPos(PixelScene.uiCamera.width - attack.getWidth(), this.toolbar.top() - attack.getHeight())
    this.add(attack)

    this.log = new GameLog()
    this.log.camera = PixelScene.uiCamera
    this.log.setRect(0, this.toolbar.top(), attack.left(), 0)
    this.add(this.log)

    const busy = new BusyIndicator()
    busy.camera = PixelScene.uiCamera
    busy.x = 1
    busy.y = sb.bottom() + 1
    this.add(busy)
    // InterlevelScene comes through `late`: Actor reaches this scene through
    // Dungeon, and InterlevelScene reaches the hero and his buffs.
    const InterlevelScene = late.InterlevelScene

    switch (InterlevelScene.mode) {
      case 'RESURRECT':
        if (Dungeon.hero !== null) {
          // WandOfBlink comes through `late` for the usual reason: it is a
          // Wand, and Wand reaches Dungeon through this very scene.
          late.WandOfBlink.appear(Dungeon.hero, Dungeon.level.entrance)
          new Flare(8, 32).flareColor(0xffff66, true).show(this.hero, 2)
        }
        break
      case 'RETURN':
        if (Dungeon.hero !== null) {
          late.WandOfBlink.appear(Dungeon.hero, Dungeon.hero.pos)
        }
        break
      case 'FALL':
        Chasm.heroLand()
        break
      case 'DESCEND':
        // The region's card, shown the first time the hero reaches its top floor.
        switch (Dungeon.depth) {
          case 1:
            WndStory.showChapter(ID_SEWERS)
            break
          case 6:
            WndStory.showChapter(ID_PRISON)
            break
          case 11:
            WndStory.showChapter(ID_CAVES)
            break
          case 16:
            WndStory.showChapter(ID_METROPOLIS)
            break
          case 22:
            WndStory.showChapter(ID_HALLS)
            break
        }
        // Depth 22 is the last floor, where the rule no longer applies.
        if (Dungeon.hero?.isAlive() === true && Dungeon.depth !== 22) {
          Badges.validateNoKilling()
        }
        break
      default:
    }

    const dropped = Dungeon.droppedItems.get(Dungeon.depth)
    if (dropped !== undefined) {
      for (const item of dropped) {
        const pos = Dungeon.level.randomRespawnCell()
        if (item instanceof late.Potion) {
          item.shatter(pos)
        } else if (item instanceof late.PlantSeed) {
          Dungeon.level.plant(item, pos)
        } else {
          Dungeon.level.drop(item, pos)
        }
      }
      Dungeon.droppedItems.delete(Dungeon.depth)
    }

    Camera.main.target = this.hero

    if (InterlevelScene.mode !== 'NONE') {
      if (Dungeon.depth < Statistics.deepestFloor) {
        GLog.h(GameScene.TXT_WELCOME_BACK, Dungeon.depth)
      } else {
        GLog.h(GameScene.TXT_WELCOME, Dungeon.depth)
        Sample.INSTANCE.play(Assets.SND_DESCEND)
      }
      switch (Dungeon.level.feeling) {
        case 'CHASM':
          GLog.w(GameScene.TXT_CHASM)
          break
        case 'WATER':
          GLog.w(GameScene.TXT_WATER)
          break
        case 'GRASS':
          GLog.w(GameScene.TXT_GRASS)
          break
        default:
      }
      // Upstream asks `level instanceof RegularLevel`; every ported level is one.
      if ((Dungeon.level as RegularLevel).secretDoors > VisualRandom.IntRange(3, 4)) {
        GLog.w(GameScene.TXT_SECRETS)
      }
      if (Dungeon.nightMode && !Dungeon.bossLevel()) {
        GLog.w(GameScene.TXT_NIGHT_MODE)
      }

      InterlevelScene.mode = 'NONE'

      this.fadeIn()
    }
  }

  /** Back (Escape): cancel what is pending -- an action, a cell to choose -- or else open the menu. */
  protected override onBackPressed(): void {
    if (!GameScene.cancel()) {
      // WndGame comes through `late`: it reaches the title and interlevel scenes.
      this.add(new late.WndGame())
    }
  }

  /** The menu key opens the pack, when the hero can act. */
  protected override onMenuPressed(): void {
    if (Dungeon.hero?.ready === true) {
      GameScene.selectItem(null, 'ALL', null)
    }
  }

  /**
   * Keyboard play (KeyBindings). Added after the scene's own key listener, so
   * it hears keys first; it consumes only the ones it binds, so Escape still
   * reaches the scene. An open window takes every key before either.
   */
  private readonly keyBindings: Listener<Key> = {
    onSignal: (key: Key): void => {
      if (!key.pressed) {
        return
      }
      const action = KeyBindings.actionOf(key.code)
      const hero = Dungeon.hero
      if (action === null || hero === null) {
        return
      }
      Keys.event.cancel()
      // A held step key walks by itself (walkOn); the browser's repeats of it,
      // at its own pace, would only land mid-step and cancel the step.
      if (key.repeat && action.kind === 'step') {
        return
      }
      // Anything else the player does takes over from exploring.
      if (action.kind !== 'explore') {
        Explore.stop()
      }

      // The same rule that enables the toolbar's buttons; a step goes through
      // the cell selector, which applies it for itself.
      const ready = hero.ready
      switch (action.kind) {
        case 'step':
          this.held = { code: key.code, offset: action.offset, time: 0, enemies: hero.countVisibleEnemies() }
          GameScene.handleCell(hero.pos + action.offset)
          break
        case 'attack':
          if (ready) GameScene.strikeNearest(hero)
          break
        case 'wait':
          if (ready) hero.rest(false)
          break
        case 'rest':
          if (ready) hero.rest(true)
          break
        case 'search':
          if (ready) hero.search(true)
          break
        case 'inventory':
          if (ready || !hero.isAlive()) {
            GameScene.show(new WndBag(hero.belongings.backpack, null, 'ALL', null))
          }
          break
        case 'examine':
          if (ready) Toolbar.selectCellToExamine()
          break
        case 'quickslot':
          if (ready) QuickSlot.use(action.primary)
          break
        case 'messages':
          GameScene.show(new WndMessages())
          break
        case 'explore':
          if (Explore.isActive()) {
            Explore.stop()
          } else if (ready) {
            Explore.start()
          }
          break
        case 'travel':
          if (ready) Explore.travel(action.down)
          break
      }
    },
  }

  /**
   * Web addition (PORTING.md, "Quality of life"): the step key held, its
   * step, how long it has been down, and the enemies in view when it went.
   */
  private held: { code: number; offset: number; time: number; enemies: number } | null = null

  /** Seconds a step key is down before it walks on: a tap is one step. */
  private static readonly HOLD = 0.25

  /**
   * A held step key takes the next step each time the hero is ready: not
   * under a window, not while aiming, and not onto the stairs (a press takes
   * them). A new enemy in view stops it, as it stops exploring.
   */
  private walkOn(): void {
    const held = this.held
    const hero = Dungeon.hero
    if (held === null || hero === null) {
      return
    }
    if (!Keys.isHeld(held.code)) {
      this.held = null
      return
    }
    held.time += Game.elapsed
    if (
      held.time < GameScene.HOLD ||
      !hero.ready ||
      hero.paralysed ||
      [...Window.open].some((w) => (w.parent ?? null) !== null) ||
      GameScene.cellSelector?.listener !== GameScene.defaultCellListener
    ) {
      return
    }
    const enemies = hero.countVisibleEnemies()
    const cell = hero.pos + held.offset
    if (enemies > held.enemies || cell === Dungeon.level.entrance || cell === Dungeon.level.exit) {
      this.held = null
      return
    }
    held.enemies = enemies
    GameScene.handleCell(cell)
  }

  /**
   * Strikes the nearest enemy (the strike key): the attack button's target
   * if it is beside the hero, else the nearest beside him, diagonals and all;
   * with none beside him, he walks to the nearest he can see, and strikes.
   */
  public static strikeNearest(hero: NonNullable<typeof Dungeon.hero>): void {
    const enemies: Mob[] = []
    for (let i = 0; i < hero.countVisibleEnemies(); i++) {
      enemies.push(hero.visibleEnemy(i))
    }
    if (enemies.length === 0) {
      return
    }
    const current = AttackIndicator.current()
    const target =
      current !== null && enemies.includes(current) && Level.adjacent(hero.pos, current.pos)
        ? current
        : enemies.reduce((a, b) =>
            Level.distance(hero.pos, b.pos) < Level.distance(hero.pos, a.pos) ? b : a,
          )
    AttackIndicator.target(target)
    hero.handle(target.pos)
  }

  public override destroy(): void {
    Keys.event.remove(this.keyBindings)
    GameScene.scene = null
    Badges.saveGlobal()

    super.destroy()
  }

  public override pause(): void {
    // Upstream saves the game whenever the app is backgrounded.
    Dungeon.saveAll()
    Badges.saveGlobal()
  }

  public override update(): void {
    if (Dungeon.hero === null) {
      return
    }

    super.update()

    this.water.offset(0, -5 * Game.elapsed)

    Actor.process()
    // Auto-explore takes its next step once the hero is ready for one.
    Explore.step()
    this.walkOn()

    if (Dungeon.hero.ready && !Dungeon.hero.paralysed) {
      this.log.newLine()
    }

    if (GameScene.cellSelector !== null) {
      GameScene.cellSelector.enabled = Dungeon.hero.ready
    }
  }

  private addHeapSprite(heap: Heap): void {
    const sprite = (heap.sprite = this.heaps.recycle(ItemSprite) as ItemSprite)
    sprite.revive()
    sprite.link(heap)
    this.heaps.add(sprite)
  }

  /** An item falling into a chasm: it spins away and is gone. */
  private addDiscardedSprite(heap: Heap): void {
    const sprite = (heap.sprite = this.heaps.recycle(DiscardedItemSprite) as DiscardedItemSprite)
    sprite.revive()
    sprite.link(heap)
    this.heaps.add(sprite)
  }

  /** Upstream `add( Heap )`. */
  public static addHeap(heap: Heap): void {
    GameScene.scene?.addHeapSprite(heap)
  }

  public static discard(heap: Heap): void {
    GameScene.scene?.addDiscardedSprite(heap)
  }

  public static pickUp(item: Item): void {
    GameScene.scene?.toolbar.pickup(item)
  }

  public static show(wnd: Window): void {
    GameScene.cancelCellSelector()
    GameScene.scene?.add(wnd)
  }

  public static selectItem(listener: WndBagListener | null, mode: WndBagMode, title: string | null): WndBag {
    GameScene.cancelCellSelector()

    const wnd =
      mode === 'SEED' ? WndBag.seedPouch(listener, mode, title) : WndBag.lastBag(listener, mode, title)
    GameScene.scene?.add(wnd)

    return wnd
  }

  private addPlantSprite(plant: Plant): void {
    plant.sprite = this.plants.recycle(PlantSprite) as PlantSprite
    plant.sprite.reset(plant)
  }

  /** Upstream `add( Plant )`. */
  public static addPlant(plant: Plant): void {
    GameScene.scene?.addPlantSprite(plant)
  }

  private addBlobSprite(gas: Blob): void {
    if (gas.emitter === null) {
      this.gases.add(new BlobEmitter(gas))
    }
  }

  /** Upstream `add( Blob )`. */
  public static addBlob(gas: Blob): void {
    Actor.add(gas)
    GameScene.scene?.addBlobSprite(gas)
  }

  private addMobSprite(mob: Mob): void {
    const sprite = mob.createSprite()
    sprite.visible = Dungeon.visible[mob.pos]
    this.mobs.add(sprite)
    sprite.link(mob)
  }

  /** Upstream `add( Mob )`: put a mob on the level, into the turn order, on screen. */
  public static addMob(mob: Mob): void {
    Dungeon.level.mobs.add(mob)
    Actor.add(mob)
    Actor.occupyCell(mob)
    GameScene.scene?.addMobSprite(mob)
  }

  /** Upstream `add( Mob, float delay )`. */
  public static addMobDelayed(mob: Mob, delay: number): void {
    Dungeon.level.mobs.add(mob)
    Actor.addDelayed(mob, delay)
    Actor.occupyCell(mob)
    GameScene.scene?.addMobSprite(mob)
  }

  public brightness(value: boolean): void {
    this.water.rm =
      this.water.gm =
      this.water.bm =
      this.tiles.rm =
      this.tiles.gm =
      this.tiles.bm =
        value ? 1.5 : 1.0
    if (value) {
      this.fog.am = +2
      this.fog.aa = -1
    } else {
      this.fog.am = +1
      this.fog.aa = 0
    }
  }

  public static afterObserve(): void {
    const scene = GameScene.scene
    if (scene !== null) {
      scene.fog.updateVisibility(Dungeon.visible, Dungeon.level.visited, Dungeon.level.mapped)

      for (const mob of Dungeon.level.mobs) {
        if (mob.sprite !== null) {
          mob.sprite.visible = Dungeon.visible[mob.pos]
        }
      }
    }
  }

  public static updateMap(): void {
    if (GameScene.scene !== null) {
      GameScene.scene.tiles.updated.set(0, 0, Level.WIDTH, Level.HEIGHT)
    }
  }

  /** Upstream `updateMap( int cell )`. */
  public static updateMapCell(cell: number): void {
    if (GameScene.scene !== null) {
      GameScene.scene.tiles.updated.union(cell % Level.WIDTH, idiv(cell, Level.WIDTH))
    }
  }

  public static discoverTile(pos: number, oldValue: number): void {
    if (GameScene.scene !== null) {
      GameScene.scene.tiles.discover(pos, oldValue)
    }
  }

  /** Places a banner centred across, a third of the way down the UI camera. */
  /** Shows what the cell selector is asking for; closing the toast cancels it. */
  private prompt(text: string | null): void {
    if (this.promptToast !== null) {
      this.promptToast.killAndErase()
      this.promptToast = null
    }

    if (text !== null) {
      const toast = new (class extends Toast {
        protected override onClose(): void {
          GameScene.cancel()
        }
      })(text)
      toast.camera = PixelScene.uiCamera
      toast.setPos((PixelScene.uiCamera.width - toast.getWidth()) / 2, PixelScene.uiCamera.height - 60)
      this.add(toast)
      this.promptToast = toast
    }
  }

  private showBanner(banner: Banner): void {
    banner.camera = PixelScene.uiCamera
    banner.x = PixelScene.align(PixelScene.uiCamera, (PixelScene.uiCamera.width - banner.getWidth()) / 2)
    banner.y = PixelScene.align(PixelScene.uiCamera, (PixelScene.uiCamera.height - banner.getHeight()) / 3)
    this.add(banner)
  }

  /** The GAME OVER card, shown once the run is past saving. */
  public static gameOver(): void {
    // Built inside the guard, not outside it: the banner reaches for its
    // texture as it is constructed, and a headless run has none.
    const scene = GameScene.scene
    if (scene !== null) {
      const gameOver = Banner.of(BannerSprites.get('GAME_OVER'))
      gameOver.show(0x000000, 1)
      scene.showBanner(gameOver)
    }

    Sample.INSTANCE.play(Assets.SND_DEATH)
  }

  public static bossSlain(): void {
    if (Dungeon.hero?.isAlive() === true) {
      const scene = GameScene.scene
      if (scene !== null) {
        const bossSlain = Banner.of(BannerSprites.get('BOSS_SLAIN'))
        bossSlain.show(0x000000, 0.3, 5)
        scene.showBanner(bossSlain)
      }

      Sample.INSTANCE.play(Assets.SND_BOSS)
    }
  }

  /** The whole screen flashes this colour and fades back. */
  public static flash(color: number): void {
    // `>>> 0` keeps the ARGB value unsigned, as Java's int reads it.
    GameScene.scene?.fadeIn((0xff000000 | color) >>> 0, true)
  }

  /**
   * A pooled FloatingText for the damage numbers.
   *
   * FloatingText comes through `late`: it is built on this scene's own status
   * group, and importing it here would be a plain two-way cycle.
   */
  public static status(): FloatingText | null {
    return (GameScene.scene?.statuses.recycle(late.FloatingText) as FloatingText | undefined) ?? null
  }

  public static spellSprite(): SpellSprite | null {
    return (GameScene.scene?.spells.recycle(SpellSprite) as SpellSprite | undefined) ?? null
  }

  public static effect(effect: Visual): void {
    GameScene.scene?.effects.add(effect)
  }

  /** A pooled emitter for one effect; it kills itself once its particles are gone. */
  /**
   * A pooled Ripple on the terrain layer, so it sits under everything.
   *
   * Ripple comes through `late` for the same reason FloatingText does.
   */
  public static ripple(pos: number): Ripple | null {
    const ripple = GameScene.scene?.ripples.recycle(late.Ripple) as Ripple | undefined
    ripple?.reset(pos)
    return ripple ?? null
  }

  public static emitter(): Emitter | null {
    const scene = GameScene.scene
    if (scene !== null) {
      const emitter = scene.emitters.recycle(Emitter) as Emitter
      emitter.revive()
      return emitter
    } else {
      return null
    }
  }

  public static handleCell(cell: number): void {
    GameScene.cellSelector?.select(cell)
  }

  public static selectCell(listener: CellSelectorListener): void {
    if (GameScene.cellSelector !== null) {
      GameScene.cellSelector.listener = listener
    }
    GameScene.scene?.prompt(listener.prompt())
  }

  private static cancelCellSelector(): boolean {
    const selector = GameScene.cellSelector
    if (
      selector !== null &&
      selector.listener !== null &&
      selector.listener !== GameScene.defaultCellListener
    ) {
      selector.cancel()
      return true
    } else {
      return false
    }
  }

  public static cancel(): boolean {
    const hero = Dungeon.hero
    if (hero !== null && (hero.curAction !== null || hero.restoreHealth)) {
      hero.curAction = null
      hero.restoreHealth = false
      return true
    } else {
      return GameScene.cancelCellSelector()
    }
  }

  public static ready(): void {
    GameScene.selectCell(GameScene.defaultCellListener)
    QuickSlot.cancel()
  }

  /** The hero acts on whatever cell is tapped. */
  private static readonly defaultCellListener: CellSelectorListener = {
    onSelect(cell: number | null): void {
      Explore.stop()
      const hero = Dungeon.hero
      if (hero !== null && hero.handle(cell ?? -1)) {
        hero.next()
      }
    },
    prompt(): string | null {
      return null
    },
  }
}

// CharSprite borrows emitters from the scene; see late.ts.
bindLate('GameScene', GameScene)
