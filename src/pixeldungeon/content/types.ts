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

/**
 * The shapes of content data: what a mob, an item, a table is, as numbers and
 * names rather than code. Classes are named by their upstream path below
 * `com.watabou.pixeldungeon` (`items.Gold`, `sprites.GnollSprite`,
 * `actors.buffs.Poison`), so data, saves and upstream stay in step.
 *
 * Web addition (PORTING.md, "Divergences"); no upstream counterpart.
 */

/** A damage range, rolled as upstream rolls it (`Random.NormalIntRange`). */
export type Range = readonly [min: number, max: number]

/** The AI state a mob starts in (`Mob.SLEEPEING` and the rest). */
export type MobStateName = 'SLEEPING' | 'HUNTING' | 'WANDERING' | 'FLEEING' | 'PASSIVE'

/** What a mob drops: one item class, or a draw from a Generator category. */
export type LootDef =
  { readonly item: string; readonly chance: number } | { readonly category: string; readonly chance: number }

export interface MobDef {
  readonly name?: string
  readonly description?: string
  /** A sprite class: `sprites.GnollSprite`. */
  readonly sprite?: string
  readonly hp?: number
  /** `defenseSkillBase`. */
  readonly defense?: number
  /** `attackSkill`, against anyone. */
  readonly attack?: number
  readonly damage?: Range
  /** `dr`: damage absorbed. */
  readonly armor?: number
  readonly exp?: number
  /** Past this hero level, no experience. */
  readonly maxLvl?: number
  readonly loot?: LootDef
  /** `baseSpeed`: 2 moves twice a turn. */
  readonly speed?: number
  /** Turns an attack takes. */
  readonly attackDelay?: number
  readonly flying?: boolean
  readonly state?: MobStateName
  /** Classes (buffs, blobs) it takes half damage from. */
  readonly resistances?: readonly string[]
  /** Classes it is immune to. */
  readonly immunities?: readonly string[]
  /**
   * Numbers a mob's own behaviour reads (`Mob.param`): Brute's
   * `enragedDamage`, say. Free-form, so a mod can tune them too.
   */
  readonly params?: Readonly<Record<string, number | Range>>
}
