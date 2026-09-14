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
import type { Char } from '../Char'

/**
 * What the hero is doing across turns. `Hero.act` resumes the current action
 * each turn — walking one more step, say — until it completes or is interrupted.
 */
export class HeroAction {
  public dst = 0
}

export class Move extends HeroAction {
  constructor(dst: number) {
    super()
    this.dst = dst
  }
}

export class PickUp extends HeroAction {
  constructor(dst: number) {
    super()
    this.dst = dst
  }
}

export class OpenChest extends HeroAction {
  constructor(dst: number) {
    super()
    this.dst = dst
  }
}

export class Buy extends HeroAction {
  constructor(dst: number) {
    super()
    this.dst = dst
  }
}

export class Interact extends HeroAction {
  /** An NPC; typed loosely until the npcs package is ported. */
  public npc: Char

  constructor(npc: Char) {
    super()
    this.npc = npc
  }
}

export class Unlock extends HeroAction {
  constructor(door: number) {
    super()
    this.dst = door
  }
}

export class Descend extends HeroAction {
  constructor(stairs: number) {
    super()
    this.dst = stairs
  }
}

export class Ascend extends HeroAction {
  constructor(stairs: number) {
    super()
    this.dst = stairs
  }
}

export class Cook extends HeroAction {
  constructor(pot: number) {
    super()
    this.dst = pot
  }
}

export class Attack extends HeroAction {
  public target: Char

  constructor(target: Char) {
    super()
    this.target = target
  }
}
