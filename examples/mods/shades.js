// An example code mod for the Pixel Dungeon web port: the shade, a monster
// with an AI of its own. Install it from the title's settings, Mods,
// Install mod, or try it with ?devmods=shades.js on the dev server.
//
// The shade casts cold bolts from afar and will not be caught: close in and
// it blinks away, a few times; out of blinks, it backs off and gathers itself
// to blink again. Its bolts can leave frostbite, which bites each turn.
//
// What it shows (MODDING.md, "A monster with its own AI"):
//   - data first: its numbers, its bolt, and what its hits do are data, as a
//     JSON mod would give them; the code does only what data cannot;
//   - an AI state of its own, kept in saves (addState);
//   - one of the game's states, changed (its hunting);
//   - fields kept in saves (storeInBundle and restoreFromBundle);
//   - a buff of its own, laid by the data's onHit;
//   - its own text, under its id, for translations to reach.

export const mod = {
  id: 'shades',
  name: 'Shades',
  description: 'A shade on depths 2 to 4 that keeps its distance and blinks away.',
  mobs: {
    'shades:Shade': {
      name: 'shade',
      description:
        'A cold shape at the edge of the light. It casts from afar, and slips away when you close in.',
      sprite: 'sprites.WraithSprite',
      hp: 12,
      defense: 9,
      attack: 11,
      damage: [1, 3],
      exp: 4,
      maxLvl: 9,
      // DataMob's ranged attack: it casts when it has a clear line.
      ai: 'ranged',
      bolt: { missile: 'coldLight', damage: [2, 4] },
      // Its own buff: data lays it, through Frostbite's set(duration).
      onHit: [{ buff: 'shades:Frostbite', chance: 0.5, duration: 4 }],
      // Numbers its code reads (this.param): the blinks it starts with, and
      // the turns it gathers itself for one more.
      params: { blinks: 2, gather: 6 },
    },
  },
  spawns: {
    depths: {
      2: [
        [1, 'Rat'],
        [1, 'Gnoll'],
        [0.5, 'shades:Shade'],
      ],
      3: [
        [1, 'Rat'],
        [1, 'Gnoll'],
        [1, 'Crab'],
        [0.6, 'shades:Shade'],
      ],
      4: [
        [1, 'Rat'],
        [2, 'Gnoll'],
        [3, 'Crab'],
        [1, 'shades:Shade'],
        [0.02, 'Swarm'],
      ],
    },
  },
  // A mod's own text is keyed under its id; a translation can give it too.
  strings: {
    'shades:Frostbite.name': 'Frostbitten',
    'shades:Frostbite.death': 'Frozen by a shade on level %d',
    'shades:Frostbite.killed': 'The cold takes you...',
    'shades:Shade.blink': 'The shade blinks away!',
    'shades:Shade.gathered': 'gathered',
    'shades:Shade.gathering': 'This %s is gathering itself',
  },
}

export function register(api) {
  const { Actor, Buff, DataMob } = api.classes
  const { Dungeon, Level, Random, Ballistica, GLog, BuffIndicator, text } = api.game
  const { appear, CellEmitter, Speck } = api.effects

  // Frostbite: a point of damage a turn while it lasts. DataMob lays it from
  // the onHit entry and gives it its duration through set().
  class Frostbite extends Buff {
    constructor() {
      super()
      this.left = 0
    }

    set(duration) {
      this.left = Math.max(this.left, duration)
    }

    act() {
      if (this.target.isAlive()) {
        this.target.damage(1, this)
        this.spend(Actor.TICK)
        if ((this.left -= Actor.TICK) <= 0) {
          this.detach()
        }
      } else {
        this.detach()
      }
      return true
    }

    icon() {
      return BuffIndicator.FROST
    }

    toString() {
      return text('shades:Frostbite.name')
    }

    // A buff that can kill the hero says how (a "Doom"): the rankings show it.
    onDeath() {
      Dungeon.fail(text('shades:Frostbite.death').replace('%d', String(Dungeon.depth)))
      GLog.n(text('shades:Frostbite.killed'))
    }

    storeInBundle(bundle) {
      super.storeInBundle(bundle)
      bundle.put('left', this.left)
    }

    restoreFromBundle(bundle) {
      super.restoreFromBundle(bundle)
      this.left = bundle.getFloat('left')
    }
  }
  api.registerClass('shades:Frostbite', Frostbite)

  // An AI state is an object with act(enemyInFOV, justAlerted), which spends
  // the mob's time and returns true (or false while an animation plays), and
  // status(), the line the examine window shows.

  // Its hunting: the game's, except that a hero who closes in is blinked
  // away from, or backed away from once it is out of blinks. Cornered, with
  // nowhere to blink to, it fights.
  class Stalking {
    constructor(mob, hunting) {
      this.mob = mob
      this.hunting = hunting
    }

    act(enemyInFOV, justAlerted) {
      const mob = this.mob
      const enemy = mob.enemy
      if (enemyInFOV && enemy !== null && Level.adjacent(mob.pos, enemy.pos)) {
        if (mob.blinks === 0) {
          mob.state = mob.GATHERING
          return mob.GATHERING.act(enemyInFOV, justAlerted)
        }
        if (mob.blinkAway(enemy)) {
          return true
        }
      }
      return this.hunting.act(enemyInFOV, justAlerted)
    }

    status() {
      return this.hunting.status()
    }
  }

  // A state of its own: backing off from the hero while it gathers itself;
  // when it has, it has a blink again and goes back to hunting.
  class Gathering {
    constructor(mob) {
      this.mob = mob
    }

    act(enemyInFOV) {
      const mob = this.mob
      mob.enemySeen = enemyInFOV
      if (enemyInFOV && mob.enemy !== null) {
        mob.target = mob.enemy.pos
      }
      if (++mob.gathered >= mob.param('gather')) {
        mob.gathered = 0
        mob.blinks++
        mob.state = mob.HUNTING
        mob.sprite?.showStatus(0x99ccff, text('shades:Shade.gathered'))
        mob.spend(Actor.TICK)
        return true
      }
      const from = mob.pos
      if (mob.target !== -1 && mob.getFurther(mob.target)) {
        mob.spend(1 / mob.speed())
        return mob.moveSprite(from, mob.pos)
      }
      mob.spend(Actor.TICK)
      return true
    }

    status() {
      return text('shades:Shade.gathering').replace('%s', this.mob.name)
    }
  }

  // DataMob gives it the entry's numbers, its bolt and its onHit; the rest
  // is its own.
  class Shade extends DataMob {
    constructor() {
      super()
      this.useDef('shades:Shade')
      this.blinks = this.param('blinks')
      this.gathered = 0
      // Every way into hunting (noticing the hero, being struck) reaches
      // this one: it replaces the game's, which it calls on. Saves keep it
      // as HUNTING, as before.
      this.HUNTING = new Stalking(this, this.HUNTING)
      // A state of its own must be added, for saves to name it.
      this.GATHERING = this.addState('shades:GATHERING', new Gathering(this))
    }

    // A cell two to five steps off, not beside the enemy, from which it can
    // still cast at it.
    blinkAway(enemy) {
      const cells = []
      for (let cell = 0; cell < Level.LENGTH; cell++) {
        const d = Level.distance(cell, this.pos)
        if (
          d >= 2 &&
          d <= 5 &&
          Level.passable[cell] &&
          !Level.avoid[cell] &&
          Actor.findChar(cell) === null &&
          Level.distance(cell, enemy.pos) >= 3 &&
          Ballistica.cast(cell, enemy.pos, false, true) === enemy.pos
        ) {
          cells.push(cell)
        }
      }
      if (cells.length === 0) {
        return false
      }
      // The game's own dice (Random), so a seeded run, and its replay, holds.
      const cell = Random.element(cells)
      this.blinks--
      CellEmitter.get(this.pos)?.burst(Speck.factory(Speck.LIGHT), 4)
      appear(this, cell)
      if (Level.fieldOfView[cell]) {
        GLog.i(text('shades:Shade.blink'))
      }
      this.spend(Actor.TICK)
      return true
    }

    storeInBundle(bundle) {
      super.storeInBundle(bundle)
      bundle.put('blinks', this.blinks)
      bundle.put('gathered', this.gathered)
    }

    restoreFromBundle(bundle) {
      super.restoreFromBundle(bundle)
      this.blinks = bundle.getInt('blinks')
      this.gathered = bundle.getInt('gathered')
    }
  }
  api.registerClass('shades:Shade', Shade)
}
