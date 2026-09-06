/*
 * Pixel Dungeon Web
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

import { idiv } from '@/java/lang'
import { Gradient } from '@/watabou/gltextures/Gradient'
import { TextureCache } from '@/watabou/gltextures/TextureCache'
import type { Touch } from '@/watabou/input/Touchscreen'
import { BitmapText, Font } from '@/watabou/noosa/BitmapText'
import { Camera } from '@/watabou/noosa/Camera'
import { ColorBlock } from '@/watabou/noosa/ColorBlock'
import { Game } from '@/watabou/noosa/Game'
import { Image } from '@/watabou/noosa/Image'
import { Animation, MovieClip } from '@/watabou/noosa/MovieClip'
import { NinePatch } from '@/watabou/noosa/NinePatch'
import { Emitter, Factory } from '@/watabou/noosa/particles/Emitter'
import { PixelParticle, Shrinking } from '@/watabou/noosa/particles/PixelParticle'
import { Music } from '@/watabou/noosa/audio/Music'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Scene } from '@/watabou/noosa/Scene'
import { TextureFilm } from '@/watabou/noosa/TextureFilm'
import { TouchArea } from '@/watabou/noosa/TouchArea'
import { AlphaTweener } from '@/watabou/noosa/tweeners/AlphaTweener'
import { Random } from '@/watabou/utils/Random'

/**
 * Temporary entry point.
 *
 * This stands in for `com.watabou.pixeldungeon.PixelDungeon` and its TitleScene
 * until those are ported. It exercises the engine end to end — bitmap fonts,
 * nine-patch chrome, frame animation, particles, tweeners and touch input — and
 * should be deleted once the real scenes land.
 */
const PRELOAD = ['banners.png', 'font1x.png', 'chrome.png', 'rat.png']
const SOUNDS = ['snd_click.mp3']
const THEME = 'theme.mp3'

/** A stand-in for the game's FlameParticle, to exercise the emitter. */
const SPARKS = new (class extends Factory {
  public emit(emitter: Emitter, index: number, x: number, y: number): void {
    const p = emitter.recycle(Shrinking) as PixelParticle
    p.reset(x, y, 0xffdd66, 3, Random.FloatRange(0.4, 0.8))
    p.speed.polar(Random.FloatRange(-Math.PI, 0), Random.FloatRange(20, 50))
    p.acc.set(0, 40)
  }

  public override lightMode(): boolean {
    return true
  }
})()

class BootScene extends Scene {
  public override create(): void {
    super.create()

    // Integer zoom keeps the pixel art crisp, the way PixelScene does.
    const zoom = Math.max(2, Math.floor(Game.density * 2))
    Camera.reset(Camera.createFullscreen(zoom))
    const cam = Camera.main

    this.add(new ColorBlock(cam.width, cam.height, 0xff1a1a1a))

    const banner = new Image('banners.png')
    banner.x = idiv(cam.width - banner.width, 2)
    banner.y = 8
    this.add(banner)

    // Fonts are authored with fully transparent pixels as the glyph separator.
    const fontTex = TextureCache.get('font1x.png')
    if (fontTex.bmp === null) {
      throw new Error('font texture has no readable bitmap')
    }
    const font = Font.colorMarked(fontTex, fontTex.bmp, fontTex.height, 0x00000000, Font.LATIN_FULL)
    font.baseLine = 6
    font.tracking = -1

    // Window chrome: the game's Chrome.Type.WINDOW is a 22x22 patch, 7px margin.
    const panel = NinePatch.regionUniform('chrome.png', 0, 0, 22, 22, 7)
    panel.size(130, 26)
    panel.x = idiv(cam.width - 130, 2)
    panel.y = banner.y + banner.height + 8
    this.add(panel)

    const label = new BitmapText('Tap anywhere for sparks', font)
    label.measure()
    label.x = panel.x + idiv(130 - label.width, 2)
    label.y = panel.y + 9
    this.add(label)

    // A gradient strip: a 1px-tall texture stretched, sampled LINEAR.
    const bar = new Image(new Gradient([0xff2a1a4a, 0xffc86432, 0xffffe08a]))
    bar.scale.set(6, 6)
    bar.x = idiv(cam.width - 3 * 6, 2)
    bar.y = panel.y + 32
    this.add(bar)

    // A rat, animated from its 16x15 sprite grid.
    const rat = new MovieClip('rat.png')
    const frames = TextureFilm.grid('rat.png', 16, 15)
    rat.play(new Animation(10, true).framesFrom(frames, 6, 7, 8, 9, 10))
    rat.x = idiv(cam.width - 16, 2)
    rat.y = panel.y + 48
    this.add(rat)

    // Fade the banner in, to exercise the tweeners.
    banner.setAlpha(0)
    this.add(new AlphaTweener(banner, 1, 1.5))

    const emitter = new Emitter()
    // An idle emitter reaps itself on its first update (autoKill + no living
    // particles). The game always creates emitters on demand and bursts at once;
    // this one is long-lived, so it has to opt out.
    emitter.autoKill = false
    this.add(emitter)

    this.add(
      new (class extends TouchArea {
        protected override onClick(touch: Touch): void {
          const p = cam.screenToCamera(touch.start.x, touch.start.y)
          emitter.pos(p.x, p.y)
          emitter.burst(SPARKS, 12)
          Sample.INSTANCE.play('snd_click.mp3')
        }
      })(0, 0, cam.width, cam.height),
    )
  }
}

async function main(): Promise<void> {
  const canvas = document.getElementById('game')
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error('Missing #game canvas')
  }

  await TextureCache.preload(PRELOAD)

  Sample.INSTANCE.load(...SOUNDS)
  // Refused until the first gesture; the audio layer retries it then.
  Music.INSTANCE.play(THEME, true)

  new Game(BootScene).start(canvas)
}

void main()
