/*
 * Pixel Dungeon Web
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

import { Game } from '@/watabou/noosa/Game'
import { text } from '@/pixeldungeon/content/Strings'
import { Daily } from '@/pixeldungeon/Daily'
import { PixelDungeon } from '@/pixeldungeon/PixelDungeon'
import { Replay } from '@/pixeldungeon/Replay'
import { StartScene } from '@/pixeldungeon/scenes/StartScene'
import { downloadReplay, watchReplay } from '@/pixeldungeon/ReplayHost'
import { WndMessage } from './WndMessage'
import { WndOptions } from './WndOptions'

/**
 * Replays, from the title's settings: one watched from a file, or the last
 * run that ended watched or saved. Web addition (PORTING.md, "Replays").
 */
export class WndReplays extends WndOptions {
  private readonly actions: (() => void)[]

  constructor() {
    const last = Replay.last()
    const day = Daily.today()
    const actions: [string, () => void][] = [
      [text('windows.WndReplays.TXT_DAILY'), () => WndReplays.daily(day)],
      [text('windows.WndReplays.TXT_WATCH_FILE'), () => WndReplays.pickFile()],
    ]
    if (last !== null) {
      actions.push([
        text('windows.WndReplays.TXT_WATCH_LAST'),
        () => void WndReplays.watch(JSON.stringify(last)),
      ])
      actions.push([text('windows.WndReplays.TXT_SAVE_LAST'), () => downloadReplay(last)])
    }
    const best = Daily.best(day)
    const info =
      (best === null
        ? text('windows.WndReplays.TXT_DAILY_NONE')
        : text('windows.WndReplays.TXT_DAILY_BEST')
            .replace('%1$s', String(best.score))
            .replace('%2$s', best.heroClass.toLowerCase())
            .replace('%3$s', String(best.depth))) +
      '\n\n' +
      text('windows.WndReplays.TXT_INFO') +
      (last?.result !== undefined && last.result !== ''
        ? '\n\n' + text('windows.WndReplays.TXT_LAST').replace('%s', last.result)
        : '')
    super(text('windows.WndReplays.TXT_TITLE'), info, ...actions.map(([label]) => label))
    this.actions = actions.map(([, act]) => act)
  }

  protected override onSelect(index: number): void {
    this.actions[index]?.()
  }

  /** The next run is today's challenge: off to choose the hero. */
  private static daily(day: string): void {
    Daily.start(day)
    PixelDungeon.switchNoFade(StartScene)
  }

  private static async watch(json: string): Promise<void> {
    try {
      await watchReplay(json)
    } catch (e) {
      Game.getScene()?.add(new WndMessage(e instanceof Error ? e.message : String(e)))
    }
  }

  private static pickFile(): void {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json,application/json'
    input.addEventListener('change', () => {
      const file = input.files?.[0]
      if (file !== undefined) {
        void file.text().then((json) => WndReplays.watch(json))
      }
    })
    input.click()
  }
}
