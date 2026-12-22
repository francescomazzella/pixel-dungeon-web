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

import type { Touch } from '@/watabou/input/Touchscreen'
import { BitmapText } from '@/watabou/noosa/BitmapText'
import { Camera } from '@/watabou/noosa/Camera'
import { Image } from '@/watabou/noosa/Image'
import { BitmaskEmitter } from '@/watabou/noosa/particles/BitmaskEmitter'
import { Emitter } from '@/watabou/noosa/particles/Emitter'
import { NinePatch } from '@/watabou/noosa/NinePatch'
import { TouchArea } from '@/watabou/noosa/TouchArea'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Button } from '@/watabou/noosa/ui/Button'
import { Component } from '@/watabou/noosa/ui/Component'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { late } from '@/pixeldungeon/late'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { HeroSprite } from '@/pixeldungeon/sprites/HeroSprite'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { BloodParticle } from '@/pixeldungeon/effects/particles/BloodParticle'
import { BuffIndicator } from './BuffIndicator'
import { Compass } from './Compass'
import { DangerIndicator } from './DangerIndicator'
import { LootIndicator } from './LootIndicator'
import { ResumeButton } from './ResumeButton'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { WndHero } from '@/pixeldungeon/windows/WndHero'

/**
 * The strip across the top: avatar, health and experience bars, level, depth,
 * keys, buffs, and the tags down the right edge.
 *
 * The avatar bleeds below a quarter of health, and stars burst over it on a
 * level-up.
 */
export class StatusPane extends Component {
  private shield!: NinePatch
  private avatar!: Image
  private blood!: Emitter

  private lastTier = 0

  private hp!: Image
  private exp!: Image

  private lastLvl = -1
  private lastKeys = -1

  private level!: BitmapText
  private depth!: BitmapText
  private keys!: BitmapText

  private danger!: DangerIndicator
  private loot!: LootIndicator
  private resume!: ResumeButton
  private buffs!: BuffIndicator
  private compass!: Compass

  private btnMenu!: MenuButton

  protected override createChildren(): void {
    const hero = Dungeon.hero as Hero

    this.shield = NinePatch.margins(Assets.STATUS, 80, 0, 30 + 18, 0)
    this.add(this.shield)

    this.add(new AvatarArea())

    this.btnMenu = new MenuButton()
    this.add(this.btnMenu)

    // `lastTier` is still undefined here: createChildren() runs inside Component's
    // constructor, before this class's field initializers. Java would read the
    // field's default, 0, which is what upstream relies on.
    this.avatar = HeroSprite.avatar(hero.heroClass, 0)
    this.add(this.avatar)

    this.blood = new BitmaskEmitter(this.avatar)
    this.blood.pour(BloodParticle.FACTORY, 0.3)
    this.blood.autoKill = false
    this.blood.on = false
    this.add(this.blood)

    this.compass = new Compass(Dungeon.level.exit)
    this.add(this.compass)

    this.hp = new Image(Assets.HP_BAR)
    this.add(this.hp)

    this.exp = new Image(Assets.XP_BAR)
    this.add(this.exp)

    this.level = new BitmapText('', PixelScene.font1x)
    this.level.hardlightColor(0xffeba4)
    this.add(this.level)

    this.depth = new BitmapText(String(Dungeon.depth), PixelScene.font1x)
    this.depth.hardlightColor(0xcacfc2)
    this.depth.measure()
    this.add(this.depth)

    ;(Dungeon.hero as Hero).belongings.countIronKeys()
    this.keys = new BitmapText('', PixelScene.font1x)
    this.keys.hardlightColor(0xcacfc2)
    this.add(this.keys)

    this.danger = new DangerIndicator()
    this.add(this.danger)

    this.loot = new LootIndicator()
    this.add(this.loot)

    this.resume = new ResumeButton()
    this.add(this.resume)

    this.buffs = new BuffIndicator(hero)
    this.add(this.buffs)
  }

  protected override layout(): void {
    this.height = 32

    this.shield.size(this.width, this.shield.height)

    const camera = this.getCamera() ?? PixelScene.uiCamera
    this.avatar.x = PixelScene.align(camera, this.shield.x + 15 - this.avatar.width / 2)
    this.avatar.y = PixelScene.align(camera, this.shield.y + 16 - this.avatar.height / 2)

    this.compass.x = this.avatar.x + this.avatar.width / 2 - this.compass.origin.x
    this.compass.y = this.avatar.y + this.avatar.height / 2 - this.compass.origin.y

    this.hp.x = 30
    this.hp.y = 3

    this.depth.x = this.width - 24 - this.depth.width - 18
    this.depth.y = 6

    this.keys.y = 6

    this.layoutTags()

    this.buffs.setPos(32, 11)

    this.btnMenu.setPos(this.width - this.btnMenu.getWidth(), 1)
  }

  private layoutTags(): void {
    let pos = 18

    if (this.tagDanger) {
      this.danger.setPos(this.width - this.danger.getWidth(), pos)
      pos = this.danger.bottom() + 1
    }

    if (this.tagLoot) {
      this.loot.setPos(this.width - this.loot.getWidth(), pos)
      pos = this.loot.bottom() + 1
    }

    if (this.tagResume) {
      this.resume.setPos(this.width - this.resume.getWidth(), pos)
    }
  }

  private tagDanger = false
  private tagLoot = false
  private tagResume = false

  public override update(): void {
    super.update()

    if (
      this.tagDanger !== this.danger.visible ||
      this.tagLoot !== this.loot.visible ||
      this.tagResume !== this.resume.visible
    ) {
      this.tagDanger = this.danger.visible
      this.tagLoot = this.loot.visible
      this.tagResume = this.resume.visible

      this.layoutTags()
    }

    const hero = Dungeon.hero as Hero
    const health = hero.HP / hero.HT

    if (health === 0) {
      this.avatar.tintColor(0x000000, 0.6)
      this.blood.on = false
    } else if (health < 0.25) {
      this.avatar.tintColor(0xcc0000, 0.4)
      this.blood.on = true
    } else {
      this.avatar.resetColor()
      this.blood.on = false
    }

    this.hp.scale.x = health
    this.exp.scale.x = ((this.width / this.exp.width) * hero.exp) / hero.maxExp()

    if (hero.lvl !== this.lastLvl) {
      // Stars burst over the avatar when the level goes up -- not on the
      // first update, which only sets the number.
      if (this.lastLvl !== -1) {
        const emitter = this.recycle(Emitter) as Emitter
        emitter.revive()
        emitter.pos(27, 27)
        emitter.burst(Speck.factory(Speck.STAR), 12)
      }

      this.lastLvl = hero.lvl
      this.level.setText(String(this.lastLvl))
      this.level.measure()
      this.level.x = PixelScene.alignUI(27.5 - this.level.width / 2)
      this.level.y = PixelScene.alignUI(28.0 - this.level.baseLine() / 2)
    }

    // IronKey through `late`: a key is an Item, which the status pane sits downstream of.
    const k = late.IronKey.curDepthQuantity
    if (k !== this.lastKeys) {
      this.lastKeys = k
      this.keys.setText(String(this.lastKeys))
      this.keys.measure()
      this.keys.x = this.width - 8 - this.keys.width - 18
    }

    const tier = hero.tier()
    if (tier !== this.lastTier) {
      this.lastTier = tier
      this.avatar.copy(HeroSprite.avatar(hero.heroClass, tier))
    }
  }
}

/** Upstream's anonymous TouchArea over the avatar: shows the hero, then opens WndHero. */
class AvatarArea extends TouchArea {
  constructor() {
    super(0, 1, 30, 30)
  }

  protected override onClick(_touch: Touch): void {
    const sprite = (Dungeon.hero as Hero).sprite
    if (sprite !== null && !sprite.isVisible()) {
      Camera.main.focusOnVisual(sprite)
    }
    GameScene.show(new WndHero())
  }
}

class MenuButton extends Button {
  private image!: Image

  constructor() {
    super()

    this.width = this.image.width + 4
    this.height = this.image.height + 4
  }

  protected override createChildren(): void {
    super.createChildren()

    this.image = Image.fromRegion(Assets.STATUS, 114, 3, 12, 11)
    this.add(this.image)
  }

  protected override layout(): void {
    super.layout()

    this.image.x = this.x + 2
    this.image.y = this.y + 2
  }

  protected override onTouchDown(): void {
    this.image.brightness(1.5)
    Sample.INSTANCE.play(Assets.SND_CLICK)
  }

  protected override onTouchUp(): void {
    this.image.resetColor()
  }

  protected override onClick(): void {
    // WndGame comes through `late`: it reaches TitleScene and InterlevelScene,
    // and this pane is built by GameScene, inside Actor's own import graph.
    GameScene.show(new late.WndGame())
  }
}
