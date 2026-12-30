// An example code mod for the Pixel Dungeon web port: a wisp that grows
// each time it is struck, and comes in place of half the rats on depths
// 1 and 2. Install it from the title's settings, Mods, Install mod.
//
// A code mod is an ES module. `mod` is what a JSON mod holds, less its
// format; `register(api)` runs before that data is checked and applied, so
// the data can name the classes it registers.

export const mod = {
  id: 'wisps',
  name: 'Wisps',
  description: 'A wisp that grows each time it is struck.',
  mobs: {
    'wisps:Wisp': {
      name: 'wisp',
      description: 'A flicker of marsh light. Strike it and it only burns brighter.',
      sprite: 'sprites.BatSprite',
      hp: 6,
      defense: 6,
      attack: 8,
      damage: [1, 3],
      exp: 2,
      maxLvl: 6,
      flying: true,
    },
  },
  spawns: {
    depths: {
      1: [
        [1, 'Rat'],
        [1, 'wisps:Wisp'],
      ],
      2: [
        [1, 'Rat'],
        [1, 'Gnoll'],
        [1, 'wisps:Wisp'],
      ],
    },
  },
}

export function register(api) {
  class Wisp extends api.classes.Mob {
    constructor() {
      super()
      // Its numbers and text, from the entry above.
      this.useDef('wisps:Wisp')
    }

    damage(dmg, src) {
      super.damage(dmg, src)
      if (this.isAlive()) {
        this.HT += 2
        this.HP += 1
        this.sprite?.showStatus(0xffff44, 'brighter')
      }
    }
  }
  api.registerClass('wisps:Wisp', Wisp)
}
