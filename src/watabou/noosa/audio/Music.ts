/*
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

import { assetPath } from '@/java/assets'
import { whenUnlocked } from './context'

/**
 * Background music.
 *
 * Upstream is a Java enum singleton over Android's `MediaPlayer`; here it is a
 * singleton class over an `HTMLAudioElement`, so call sites keep writing
 * `Music.INSTANCE.play( ... )`.
 *
 * The one behavioural difference the web forces: `play()` is refused until the
 * page has been interacted with. Rather than dropping the track, a refused play
 * is queued and retried on the first gesture — so the title music starts when
 * the player first touches the screen instead of never.
 */
export class Music {
  public static readonly INSTANCE = new Music()

  private player: HTMLAudioElement | null = null

  private lastPlayed: string | null = null
  private lastLooping = false

  private enabled = true

  private volumeLevel = 1

  private constructor() {}

  public play(assetName: string | null, looping: boolean): void {
    if (this.isPlaying() && this.lastPlayed === assetName) {
      return
    }

    this.stop()

    this.lastPlayed = assetName
    this.lastLooping = looping

    if (!this.enabled || assetName === null) {
      return
    }

    const player = new Audio(assetPath(assetName))
    player.loop = looping
    player.volume = this.volumeLevel
    player.onerror = (): void => {
      // Upstream releases the player and gives up on error. Only this one:
      // a player stopped since errors too (its source cleared), later, and
      // must not take the next track's player with it, which would play on
      // unheld under the one after (the game's tune under the title's).
      if (this.player === player) {
        this.player = null
      }
    }

    this.player = player
    this.start(player)
  }

  private start(player: HTMLAudioElement): void {
    void player.play().catch(() => {
      // Autoplay was refused; retry once the player interacts with the page,
      // but only if this track is still the one that should be playing.
      whenUnlocked(() => {
        if (this.player === player && this.enabled) {
          void player.play().catch(() => undefined)
        }
      })
    })
  }

  public mute(): void {
    this.lastPlayed = null
    this.stop()
  }

  public pause(): void {
    this.player?.pause()
  }

  public resume(): void {
    const player = this.player
    if (player !== null) {
      this.start(player)
    }
  }

  public stop(): void {
    const player = this.player
    if (player !== null) {
      this.player = null
      player.onerror = null
      player.pause()
      player.removeAttribute('src')
      player.load()
    }
  }

  public volume(value: number): void {
    this.volumeLevel = value
    if (this.player !== null) {
      this.player.volume = value
    }
  }

  public isPlaying(): boolean {
    return this.player !== null && !this.player.paused
  }

  public enable(value: boolean): void {
    this.enabled = value
    if (this.isPlaying() && !value) {
      this.stop()
    } else if (!this.isPlaying() && value) {
      this.play(this.lastPlayed, this.lastLooping)
    }
  }

  public isEnabled(): boolean {
    return this.enabled
  }
}
