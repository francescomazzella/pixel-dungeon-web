// Built from packrats.ts (pnpm mod build); edit that, not this.
const mod = {
  id: "packrats",
  name: "Pack rats",
  description: "Rats that run in packs: strike one, and the rest of the pack comes.",
  mobs: {
    "packrats:PackRat": {
      name: "pack rat",
      description: "Never alone. Where there is one, the rest are not far, and they hear it squeal.",
      sprite: "sprites.RatSprite",
      hp: 7,
      defense: 3,
      attack: 8,
      damage: [1, 4],
      exp: 1,
      maxLvl: 5,
      // How far a squeal carries, in cells (this.param('call')).
      params: { call: 8 }
    }
  },
  spawns: {
    depths: {
      2: [
        [1, "Rat"],
        [1, "Gnoll"],
        [1.5, "packrats:PackRat"]
      ],
      3: [
        [1, "Rat"],
        [1, "Gnoll"],
        [1, "Crab"],
        [1, "packrats:PackRat"]
      ]
    }
  }
};
function register(api) {
  const { DataMob } = api.classes;
  const { Dungeon, Level, GLog } = api.game;
  class PackRat extends DataMob {
    constructor() {
      super();
      this.useDef("packrats:PackRat");
    }
    // Typed: `src` is whatever struck it, `this.param` reads the entry's
    // params, and the rest of the pack are the level's mobs of this class.
    damage(dmg, src) {
      super.damage(dmg, src);
      const reach = this.param("call");
      const pack = [...Dungeon.level.mobs].filter(
        (m) => m !== this && m instanceof PackRat && Level.distance(m.pos, this.pos) <= reach
      );
      for (const rat of pack) {
        rat.beckon(this.pos);
      }
      if (pack.length > 0 && Level.fieldOfView[this.pos]) {
        GLog.w("The pack rat squeals, and others answer.");
      }
    }
  }
  api.registerClass("packrats:PackRat", PackRat);
}
export {
  mod,
  register
};
