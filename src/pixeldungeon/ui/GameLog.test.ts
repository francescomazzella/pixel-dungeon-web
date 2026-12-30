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

// The log's message history (WndMessages lists it).

import { afterEach, describe, expect, it } from 'vitest'
import { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { GameLog } from './GameLog'

afterEach(() => GameLog.wipe())

describe('GameLog', () => {
  it('parses a message as upstream shows it', () => {
    expect(GameLog.parse(GLog.POSITIVE + 'you feel better')).toEqual({
      text: 'You feel better.',
      color: CharSprite.POSITIVE,
    })
    expect(GameLog.parse(GLog.NEGATIVE + 'you die...')).toEqual({
      text: 'You die...',
      color: CharSprite.NEGATIVE,
    })
    expect(GameLog.parse(GLog.WARNING + 'hungry')).toEqual({ text: 'Hungry.', color: CharSprite.WARNING })
    expect(GameLog.parse(GLog.HIGHLIGHT + 'welcome')).toEqual({ text: 'Welcome.', color: CharSprite.NEUTRAL })
    expect(GameLog.parse('what?')).toEqual({ text: 'What?', color: CharSprite.DEFAULT })
  })

  it('keeps the last HISTORY messages, in order, until wiped', () => {
    for (let i = 0; i < GameLog.HISTORY + 5; i++) {
      GameLog.remember({ text: String(i), color: 0 })
    }
    const history = GameLog.history()
    expect(history.length).toBe(GameLog.HISTORY)
    expect(history[0].text).toBe('5')
    expect(history[history.length - 1].text).toBe(String(GameLog.HISTORY + 4))
    GameLog.wipe()
    expect(GameLog.history()).toEqual([])
  })
})
