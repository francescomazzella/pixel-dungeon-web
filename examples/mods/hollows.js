// An example mod pack for the Pixel Dungeon web port: the Hollows, a new
// kind of floor. Install it from the title's settings, Mods, Install mod, or
// try it with ?devmods=hollows.js on the dev server.
//
// Depths 3 and 4 become flooded caverns: no rooms and corridors, but one
// winding cave grown from the dungeon's seed, from stair to stair, with the
// pale crabs that live in the dark.
//
// What it shows (MODDING.md, "A floor of its own"):
//   - a level class of its own (extends Level): its layout, its decorations,
//     where its monsters and items go;
//   - data and code together: the floors and the region (tiles, water,
//     grass, traps) are data, which the level's code reads;
//   - a monster from data alone, spawned on those floors;
//   - seeded, so a seed (and a replay) gives the same caves.
//
// Kept as upstream's: the quota items (strength potions, upgrade scrolls)
// every floor must place, and the stairs. Not kept: a sewer floor's quest
// giver, should he not have come by depth 2.

export const mod = {
  id: 'hollows',
  name: 'The Hollows',
  description: 'Depths 3 and 4 are flooded caverns, one winding cave from stair to stair.',
  mobs: {
    'hollows:PaleCrab': {
      name: 'pale crab',
      description: 'Bred in the dark, it has no eyes left, and no need of them: it hears you coming.',
      sprite: 'sprites.CrabSprite',
      hp: 12,
      defense: 7,
      attack: 10,
      damage: [1, 5],
      exp: 3,
      maxLvl: 8,
      speed: 1.5,
      loot: { item: 'items.food.MysteryMeat', chance: 0.15 },
    },
  },
  levels: {
    floors: {
      3: { level: 'hollows:Hollows' },
      4: { level: 'hollows:Hollows' },
    },
    regions: {
      'hollows:Hollows': {
        tiles: 'tiles2.png',
        waterTiles: 'water2.png',
        // Read by the level's code below: how much water and grass it grows.
        water: { fill: 0.48, feelingFill: 0.58, smooth: 5 },
        grass: { fill: 0.4, feelingFill: 0.5, smooth: 3 },
        traps: {
          toxic: 1,
          fire: 0,
          paralytic: 1,
          poison: 1,
          alarm: 2,
          lightning: 0,
          gripping: 2,
          summoning: 0,
        },
      },
    },
  },
  spawns: {
    depths: {
      3: [
        [1, 'Rat'],
        [1, 'Gnoll'],
        [2, 'hollows:PaleCrab'],
      ],
      4: [
        [1, 'Gnoll'],
        [2, 'Crab'],
        [2, 'hollows:PaleCrab'],
        [0.02, 'Swarm'],
      ],
    },
  },
}

export function register(api) {
  const { Actor, Level } = api.classes
  const { Dungeon, Terrain, Random, Patch, Bestiary, Generator } = api.game
  const W = Level.WIDTH

  // Trap kinds as the region names them, and their tiles: seen, and hidden.
  const TRAPS = {
    toxic: [Terrain.TOXIC_TRAP, Terrain.SECRET_TOXIC_TRAP],
    fire: [Terrain.FIRE_TRAP, Terrain.SECRET_FIRE_TRAP],
    paralytic: [Terrain.PARALYTIC_TRAP, Terrain.SECRET_PARALYTIC_TRAP],
    poison: [Terrain.POISON_TRAP, Terrain.SECRET_POISON_TRAP],
    alarm: [Terrain.ALARM_TRAP, Terrain.SECRET_ALARM_TRAP],
    lightning: [Terrain.LIGHTNING_TRAP, Terrain.SECRET_LIGHTNING_TRAP],
    gripping: [Terrain.GRIPPING_TRAP, Terrain.SECRET_GRIPPING_TRAP],
    summoning: [Terrain.SUMMONING_TRAP, Terrain.SECRET_SUMMONING_TRAP],
  }

  const inside = (cell) => {
    const x = cell % W
    const y = Math.floor(cell / W)
    return x > 0 && y > 0 && x < W - 1 && y < Level.HEIGHT - 1
  }

  // Steps from `from` to every cell `open` lets through (-1: none); a
  // cavern's cells join diagonally too, as the hero walks.
  function distances(from, open) {
    const dist = new Array(Level.LENGTH).fill(-1)
    dist[from] = 0
    const queue = [from]
    for (let i = 0; i < queue.length; i++) {
      const cell = queue[i]
      for (const n of Level.NEIGHBOURS8) {
        const next = cell + n
        if (inside(next) && open[next] && dist[next] === -1) {
          dist[next] = dist[cell] + 1
          queue.push(next)
        }
      }
    }
    return dist
  }

  class Hollows extends Level {
    constructor() {
      super()
      this.color1 = 0x534f3e
      this.color2 = 0xb9d661
      this.viewDistance = 6
    }

    // The layout: a cave grown by Patch, of which the largest connected part
    // is kept, with the stairs as far apart as it allows. Returning false
    // asks for another try. A fill of 0.51 grows about 350 cells of the
    // 900 inside the walls, winding; more makes an open field, less, pockets.
    build() {
      // A cave has no chasm: on a chasm floor, the map starts filled with it.
      if (this.feeling === 'CHASM') {
        this.feeling = 'NONE'
      }
      const cave = [...Patch.generate(0.51, 5)].map((open, cell) => open && inside(cell))

      // Its largest part: from each cell not yet reached, the part it is in.
      const reached = new Array(Level.LENGTH).fill(false)
      let largest = []
      for (let cell = 0; cell < Level.LENGTH; cell++) {
        if (cave[cell] && !reached[cell]) {
          const dist = distances(cell, cave)
          const part = []
          dist.forEach((d, c) => {
            if (d >= 0) {
              reached[c] = true
              part.push(c)
            }
          })
          if (part.length > largest.length) {
            largest = part
          }
        }
      }
      if (largest.length < 300) {
        return false
      }

      this.map.fill(Terrain.WALL)
      for (const cell of largest) {
        this.map[cell] = Terrain.EMPTY
      }

      // The entrance anywhere; the exit among the cells farthest from it.
      this.entrance = Random.element(largest)
      const open = this.map.map((t) => t === Terrain.EMPTY)
      const dist = distances(this.entrance, open)
      const far = Math.max(...dist)
      if (far < 18) {
        return false
      }
      this.exit = Random.element(largest.filter((c) => dist[c] >= far - 2))
      this.map[this.entrance] = Terrain.ENTRANCE
      this.map[this.exit] = Terrain.EXIT

      // Water and grass, as much as the region says (more on a floor whose
      // feeling is that), kept off the stairs.
      const region = this.region()
      this.paintPatch(region.water, 'WATER', () => Terrain.WATER)
      this.paintPatch(region.grass, 'GRASS', () => (Random.Int(3) === 0 ? Terrain.HIGH_GRASS : Terrain.GRASS))

      // Traps, of the region's kinds by weight; most hidden.
      const kinds = Object.keys(TRAPS)
      const weights = kinds.map((k) => region.traps[k] ?? 0)
      const nTraps = Random.IntRange(2, 3 + Dungeon.depth)
      for (let i = 0; i < nTraps && weights.some((w) => w > 0); i++) {
        const cell = Random.element(largest)
        if (this.map[cell] === Terrain.EMPTY && dist[cell] > 2) {
          const [seen, hidden] = TRAPS[kinds[Random.chances(weights)]]
          this.map[cell] = Random.Int(3) === 0 ? seen : hidden
        }
      }
      return true
    }

    paintPatch(patch, feeling, tile) {
      const fill = this.feeling === feeling ? (patch.feelingFill ?? patch.fill) : patch.fill
      const cells = Patch.generate(fill, patch.smooth)
      for (let cell = 0; cell < Level.LENGTH; cell++) {
        if (cells[cell] && this.map[cell] === Terrain.EMPTY && Level.distance(cell, this.entrance) > 1) {
          this.map[cell] = tile()
        }
      }
    }

    decorate() {
      for (let cell = W; cell < Level.LENGTH - W; cell++) {
        if (this.map[cell] === Terrain.WALL && Random.Int(6) === 0) {
          // Only walls that face the cave are seen; decorating the rest is waste.
          if (Level.NEIGHBOURS4.some((n) => this.map[cell + n] !== Terrain.WALL)) {
            this.map[cell] = Terrain.WALL_DECO
          }
        } else if (this.map[cell] === Terrain.EMPTY && Random.Int(10) === 0) {
          this.map[cell] = Terrain.EMPTY_DECO
        }
      }
    }

    nMobs() {
      return 3 + (Dungeon.depth % 5) + Random.Int(3)
    }

    // Monsters as the spawn tables give them for this depth, away from the
    // entrance.
    createMobs() {
      for (let i = 0; i < this.nMobs(); i++) {
        const mob = Bestiary.mob(Dungeon.depth)
        mob.pos = this.randomRespawnCell()
        this.mobs.add(mob)
        Actor.occupyCell(mob)
      }
    }

    randomRespawnCell() {
      let cell
      do {
        cell = Random.Int(Level.LENGTH)
      } while (
        !Level.passable[cell] ||
        Level.distance(cell, this.entrance) < 6 ||
        Dungeon.visible[cell] ||
        Actor.findChar(cell) !== null
      )
      return cell
    }

    // The floor's loot, and the items every floor must place (food, and the
    // strength potions and upgrade scrolls the run is owed).
    createItems() {
      let nItems = 3
      while (Random.Float() < 0.4) {
        nItems++
      }
      for (let i = 0; i < nItems; i++) {
        this.drop(Generator.random(), this.randomDropCell()).type = Random.Int(5) === 0 ? 'CHEST' : 'HEAP'
      }
      for (const item of this.itemsToSpawn) {
        this.drop(item, this.randomDropCell()).type = 'HEAP'
      }
    }

    randomDropCell() {
      let cell
      do {
        cell = Random.Int(Level.LENGTH)
      } while (!Level.passable[cell] || Level.avoid[cell] || cell === this.entrance || cell === this.exit)
      return cell
    }
  }
  api.registerClass('hollows:Hollows', Hollows)
}
