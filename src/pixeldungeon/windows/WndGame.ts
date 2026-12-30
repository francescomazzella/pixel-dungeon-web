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

import { Replay } from '@/pixeldungeon/Replay'
import { downloadReplay } from '@/pixeldungeon/ReplayHost'
import { WndMessages } from './WndMessages'
import { Game } from '@/watabou/noosa/Game'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { WndSettings } from './WndSettings'
import { WndChallenges } from './WndChallenges'
import { PixelDungeon } from '@/pixeldungeon/PixelDungeon'
import { bindLate, late } from '@/pixeldungeon/late'
import { InterlevelScene } from '@/pixeldungeon/scenes/InterlevelScene'
import { TitleScene } from '@/pixeldungeon/scenes/TitleScene'
import { type Icon, Icons } from '@/pixeldungeon/ui/Icons'
import { RedButton } from '@/pixeldungeon/ui/RedButton'
import { Window } from '@/pixeldungeon/ui/Window'
import { text } from '@/pixeldungeon/content/Strings'

/**
 * The in-game menu, behind the toolbar's menu button.
 *
 * Its shape changes with the run: the challenges row only appears when the run
 * has any, and "Start New Game" and "Rankings" only once the hero is dead --
 * which is how a finished run is left behind without reloading the page.
 */
export class WndGame extends Window {
  private static get TXT_MESSAGES(): string {
    return text('windows.WndGame.TXT_MESSAGES')
  }

  private static get TXT_SETTINGS(): string {
    return text('windows.WndGame.TXT_SETTINGS')
  }

  private static get TXT_CHALLEGES(): string {
    return text('windows.WndGame.TXT_CHALLEGES')
  }

  private static get TXT_RANKINGS(): string {
    return text('windows.WndGame.TXT_RANKINGS')
  }

  private static get TXT_START(): string {
    return text('windows.WndGame.TXT_START')
  }

  private static get TXT_MENU(): string {
    return text('windows.WndGame.TXT_MENU')
  }

  private static get TXT_EXIT(): string {
    return text('windows.WndGame.TXT_EXIT')
  }

  private static get TXT_RETURN(): string {
    return text('windows.WndGame.TXT_RETURN')
  }

  private static readonly WIDTH = 120
  private static readonly BTN_HEIGHT = 20
  private static readonly GAP = 2

  private pos = 0

  constructor() {
    super()

    const wnd = this

    this.addButton(
      new (class extends RedButton {
        protected override onClick(): void {
          wnd.hide()
          GameScene.show(new WndSettings(true))
        }
      })(WndGame.TXT_SETTINGS),
    )

    // Web addition (PORTING.md, "Quality of life"): every message so far.
    this.addButton(
      new (class extends RedButton {
        protected override onClick(): void {
          wnd.hide()
          GameScene.show(new WndMessages())
        }
      })(WndGame.TXT_MESSAGES),
    )

    // Web addition (PORTING.md, "Replays"): the run so far, as a replay file.
    if (Replay.current() !== null) {
      this.addButton(
        new (class extends RedButton {
          protected override onClick(): void {
            wnd.hide()
            const doc = Replay.current()
            if (doc !== null) {
              downloadReplay(doc)
            }
          }
        })(text('windows.WndGame.TXT_SAVE_REPLAY')),
      )
    }

    if (Dungeon.challenges > 0) {
      this.addButton(
        new (class extends RedButton {
          protected override onClick(): void {
            wnd.hide()
            GameScene.show(new WndChallenges(Dungeon.challenges, false))
          }
        })(WndGame.TXT_CHALLEGES),
      )
    }

    const hero = Dungeon.hero
    if (hero !== null && !hero.isAlive()) {
      const btnStart = new (class extends RedButton {
        protected override onClick(): void {
          Dungeon.hero = null
          PixelDungeon.setChallenges(Dungeon.challenges)
          InterlevelScene.mode = 'DESCEND'
          InterlevelScene.noStory = true
          Game.switchScene(InterlevelScene)
        }
      })(WndGame.TXT_START)
      this.addButton(btnStart)
      btnStart.setIcon(Icons.get(late.HeroClasses.icon(hero.heroClass) as Icon))

      this.addButton(
        new (class extends RedButton {
          protected override onClick(): void {
            // The scene comes through `late`: it pulls in Archs and the
            // windows, and this one is reached from GameScene.
            InterlevelScene.mode = 'DESCEND'
            Game.switchScene(late.RankingsScene)
          }
        })(WndGame.TXT_RANKINGS),
      )
    }

    this.addButtons(
      new (class extends RedButton {
        protected override onClick(): void {
          Dungeon.saveAll()
          Game.switchScene(TitleScene)
        }
      })(WndGame.TXT_MENU),
      new (class extends RedButton {
        protected override onClick(): void {
          Game.instance?.finish()
        }
      })(WndGame.TXT_EXIT),
    )

    this.addButton(
      new (class extends RedButton {
        protected override onClick(): void {
          wnd.hide()
        }
      })(WndGame.TXT_RETURN),
    )

    this.resize(WndGame.WIDTH, this.pos)
  }

  private addButton(btn: RedButton): void {
    this.add(btn)
    btn.setRect(0, this.pos > 0 ? (this.pos += WndGame.GAP) : 0, WndGame.WIDTH, WndGame.BTN_HEIGHT)
    this.pos += WndGame.BTN_HEIGHT
  }

  private addButtons(btn1: RedButton, btn2: RedButton): void {
    this.add(btn1)
    btn1.setRect(
      0,
      this.pos > 0 ? (this.pos += WndGame.GAP) : 0,
      (WndGame.WIDTH - WndGame.GAP) / 2,
      WndGame.BTN_HEIGHT,
    )
    this.add(btn2)
    btn2.setRect(
      btn1.right() + WndGame.GAP,
      btn1.top(),
      WndGame.WIDTH - btn1.right() - WndGame.GAP,
      WndGame.BTN_HEIGHT,
    )
    this.pos += WndGame.BTN_HEIGHT
  }
}

bindLate('WndGame', WndGame)
