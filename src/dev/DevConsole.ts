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

import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Mob } from '@/pixeldungeon/actors/mobs/Mob'
import { Content } from '@/pixeldungeon/content/Content'
import { DevMods } from '@/pixeldungeon/content/DevMods'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Item } from '@/pixeldungeon/items/Item'
import { Level } from '@/pixeldungeon/levels/Level'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'

/**
 * The dev console (dev server only; the backquote key): commands for trying
 * content without playing to it. Web addition (PORTING.md, "Mod-author
 * tools").
 */
export interface ConsoleHooks {
  /** Rebuilds the run from `depth`, as Alt+1-4 do. */
  newLevel(depth: number): void
}

const HELP = [
  'spawn <mob> [n]   a monster (Gnoll, Yog.Larva, mymod:Slime) next to you',
  'give <item> [n]   an item (Sword, items.potions.PotionOfHealing)',
  'depth <n>         a fresh floor at depth n (1-26)',
  'heal              full health',
  'find <text>       mob and item ids containing text',
  'reload            the dev mods again (?devmods=)',
  'mods              the mods in play',
].join('\n')

/** Runs one line; says what happened. */
export async function runCommand(line: string, hooks: ConsoleHooks): Promise<string> {
  const [command = '', ...args] = line.trim().split(/\s+/)
  switch (command.toLowerCase()) {
    case '':
    case 'help':
      return HELP
    case 'spawn':
      return spawn(args[0], count(args[1]))
    case 'give':
      return give(args[0], count(args[1]))
    case 'depth': {
      const depth = Number(args[0])
      if (!Number.isInteger(depth) || depth < 1 || depth > 26) {
        return 'depth takes 1-26'
      }
      if (Dungeon.hero === null) {
        return 'start a game first'
      }
      hooks.newLevel(depth)
      return `depth ${depth}`
    }
    case 'heal': {
      const hero = Dungeon.hero
      if (hero === null) {
        return 'start a game first'
      }
      hero.HP = hero.HT
      return `${hero.HP}/${hero.HT} HP`
    }
    case 'find': {
      const text = (args[0] ?? '').toLowerCase()
      const hits = [...mobIds().map((id) => 'mob  ' + id), ...itemIds().map((id) => 'item ' + id)].filter(
        (s) => s.toLowerCase().includes(text),
      )
      return hits.length === 0 ? `nothing contains "${text}"` : hits.slice(0, 40).join('\n')
    }
    case 'reload': {
      if (DevMods.active().length === 0) {
        return 'no dev mods: open the page with ?devmods=file.json'
      }
      const problems = await DevMods.reload()
      return problems.length === 0 ? `reloaded ${DevMods.active().join(', ')}` : problems.join('\n')
    }
    case 'mods': {
      const { Mods } = await import('@/pixeldungeon/content/Mods')
      const dev = DevMods.active()
      return `installed: ${Mods.active().join(', ') || 'none'}\ndev: ${dev.join(', ') || 'none'}`
    }
    default:
      return `no command "${command}" (help lists them)`
  }
}

function count(arg: string | undefined): number {
  const n = Number(arg ?? 1)
  return Number.isInteger(n) && n >= 1 ? Math.min(n, 50) : 1
}

function mobIds(): string[] {
  return Content.mobIds()
}

function itemIds(): string[] {
  return Content.itemIds()
}

/**
 * The full id `name` means: itself, or the one id ending in `.name`
 * or `:name` (`Sword` is `items.weapon.melee.Sword`, `Wisp` is
 * `wisps:Wisp`). Otherwise, why not.
 */
export function resolve(name: string, ids: readonly string[]): string | { problem: string } {
  if (ids.includes(name)) {
    return name
  }
  const lower = name.toLowerCase()
  const ends = ids.filter((id) => {
    const l = id.toLowerCase()
    return l === lower || l.endsWith('.' + lower) || l.endsWith(':' + lower)
  })
  if (ends.length === 1) {
    return ends[0]!
  }
  if (ends.length > 1) {
    return { problem: `"${name}" could be ${ends.join(', ')}` }
  }
  return { problem: `no "${name}" (find ${name.slice(0, 4).toLowerCase()} lists close ones)` }
}

function spawn(name: string | undefined, n: number): string {
  const hero = Dungeon.hero
  if (hero === null || GameScene.scene === null) {
    return 'start a game first'
  }
  if (name === undefined) {
    return 'spawn <mob> [n]'
  }
  const id = resolve(name, mobIds())
  if (typeof id !== 'string') {
    return id.problem
  }
  const Cls = Content.mobClass<new () => Mob>(id)
  let placed = 0
  for (const cell of freeCellsAround(hero.pos)) {
    if (placed === n) {
      break
    }
    const mob = new Cls()
    mob.pos = cell
    GameScene.addMob(mob)
    placed++
  }
  return placed === 0 ? 'no room next to you' : `${placed} ${id}`
}

function give(name: string | undefined, n: number): string {
  const hero = Dungeon.hero
  if (hero === null || GameScene.scene === null) {
    return 'start a game first'
  }
  if (name === undefined) {
    return 'give <item> [n]'
  }
  const id = resolve(name, itemIds())
  if (typeof id !== 'string') {
    return id.problem
  }
  const Cls = Content.classOf<new () => Item>(id)
  for (let i = 0; i < n; i++) {
    const item = new Cls()
    if (!item.collect(hero.belongings.backpack)) {
      Dungeon.level.drop(item, hero.pos).sprite?.drop()
    }
  }
  return `${n} ${id}`
}

/** Open cells by `pos`, nearest first, out to two steps. */
function freeCellsAround(pos: number): number[] {
  const cells: number[] = []
  for (const ring of [Level.NEIGHBOURS8, Level.NEIGHBOURS8.map((d) => d * 2)]) {
    for (const d of ring) {
      const c = pos + d
      if (
        c >= 0 &&
        c < Level.LENGTH &&
        Level.passable[c] &&
        Actor.findChar(c) === null &&
        !cells.includes(c)
      ) {
        cells.push(c)
      }
    }
  }
  return cells
}
