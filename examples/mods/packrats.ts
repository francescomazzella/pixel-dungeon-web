// An example code mod in TypeScript for the Pixel Dungeon web port: pack
// rats, which call the rest of the pack when one is struck.
//
// The game installs .js: build this with `pnpm mod build
// examples/mods/packrats.ts`, which checks it and writes packrats.js beside
// it. On the dev server, `?devmods=packrats.ts` serves it compiled, and
// reloads it when it changes. The types (modTypes.ts) are type imports
// only, gone once it is built, so the .js stands alone.

import type { Game, ModApi, ModData } from '../../src/pixeldungeon/content/modTypes'

export const mod: ModData = {
  id: 'packrats',
  name: 'Pack rats',
  description: 'Rats that run in packs: strike one, and the rest of the pack comes.',
  mobs: {
    'packrats:PackRat': {
      name: 'pack rat',
      description: 'Never alone. Where there is one, the rest are not far, and they hear it squeal.',
      sprite: 'sprites.RatSprite',
      hp: 7,
      defense: 3,
      attack: 8,
      damage: [1, 4],
      exp: 1,
      maxLvl: 5,
      // How far a squeal carries, in cells (this.param('call')).
      params: { call: 8 },
    },
  },
  spawns: {
    depths: {
      2: [
        [1, 'Rat'],
        [1, 'Gnoll'],
        [1.5, 'packrats:PackRat'],
      ],
      3: [
        [1, 'Rat'],
        [1, 'Gnoll'],
        [1, 'Crab'],
        [1, 'packrats:PackRat'],
      ],
    },
  },
}

export function register(api: ModApi): void {
  const { DataMob } = api.classes
  const { Dungeon, Level, GLog } = api.game

  class PackRat extends DataMob {
    constructor() {
      super()
      this.useDef('packrats:PackRat')
    }

    // Typed: `src` is whatever struck it, `this.param` reads the entry's
    // params, and the rest of the pack are the level's mobs of this class.
    public override damage(dmg: number, src: unknown): void {
      super.damage(dmg, src)
      const reach = this.param('call')
      const pack: Game<'Mob'>[] = [...Dungeon.level.mobs].filter(
        (m) => m !== this && m instanceof PackRat && Level.distance(m.pos, this.pos) <= reach,
      )
      for (const rat of pack) {
        rat.beckon(this.pos)
      }
      if (pack.length > 0 && Level.fieldOfView[this.pos]) {
        GLog.w('The pack rat squeals, and others answer.')
      }
    }
  }
  api.registerClass('packrats:PackRat', PackRat)
}
