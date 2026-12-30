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

import { type ConsoleHooks, runCommand } from './DevConsole'

/**
 * The dev console's box: the backquote key opens and closes it, Enter runs
 * a line, up and down walk the lines run before. Keys typed in it stay out
 * of the game.
 */
export function installConsole(hooks: ConsoleHooks): void {
  const box = document.createElement('div')
  box.id = 'dev-console'
  Object.assign(box.style, {
    position: 'fixed',
    left: '8px',
    right: '8px',
    bottom: '8px',
    display: 'none',
    padding: '8px',
    font: '12px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace',
    color: '#d8d2c4',
    background: 'rgba(0, 0, 0, 0.85)',
    borderRadius: '4px',
    zIndex: '10',
  })
  const out = document.createElement('pre')
  Object.assign(out.style, { margin: '0 0 6px', maxHeight: '40vh', overflow: 'auto', whiteSpace: 'pre-wrap' })
  out.textContent = 'dev console: help lists the commands'
  const input = document.createElement('input')
  input.setAttribute('aria-label', 'dev console command')
  input.spellcheck = false
  input.autocomplete = 'off'
  Object.assign(input.style, {
    width: '100%',
    boxSizing: 'border-box',
    font: 'inherit',
    color: 'inherit',
    background: '#1c1a17',
    border: '1px solid #5a554c',
    padding: '4px',
  })
  box.append(out, input)
  document.body.append(box)

  const history: string[] = []
  let back = 0
  const print = (text: string): void => {
    out.textContent += '\n' + text
    out.scrollTop = out.scrollHeight
  }
  const toggle = (): void => {
    const open = box.style.display === 'none'
    box.style.display = open ? 'block' : 'none'
    if (open) {
      input.focus()
    } else {
      input.blur()
    }
  }

  input.addEventListener('keydown', (e) => {
    e.stopPropagation()
    if (e.code === 'Backquote' || e.key === 'Escape') {
      e.preventDefault()
      toggle()
    } else if (e.key === 'Enter') {
      const line = input.value
      input.value = ''
      if (line.trim() !== '') {
        history.push(line)
      }
      back = 0
      print('> ' + line)
      void runCommand(line, hooks).then(print, (err: unknown) => print(String(err)))
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      back = Math.max(0, Math.min(history.length, back + (e.key === 'ArrowUp' ? 1 : -1)))
      input.value = back === 0 ? '' : history[history.length - back]!
    }
  })
  input.addEventListener('keyup', (e) => e.stopPropagation())

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Backquote' && !e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault()
      toggle()
    }
  })
}

/** Lets the console print from elsewhere (a mod reload). */
export function consolePrint(text: string): void {
  const out = document.querySelector('#dev-console pre')
  if (out !== null) {
    out.textContent += '\n' + text
  }
}
