// An example code mod for the Pixel Dungeon web port: a new special room,
// a pond with an island of tall grass, which levels roll like the others.
// Install it from the title's settings, Mods, Install mod.
//
// `register(api)` names the room's painter; `levels.specials` then lists
// it with upstream's fourteen, as the list is replaced whole.

export const mod = {
  id: 'ponds',
  name: 'Ponds',
  description: 'A pond with an island of tall grass, among the special rooms.',
  levels: {
    specials: [
      'ARMORY',
      'WEAK_FLOOR',
      'MAGIC_WELL',
      'CRYPT',
      'POOL',
      'GARDEN',
      'LIBRARY',
      'TREASURY',
      'TRAPS',
      'STORAGE',
      'STATUE',
      'LABORATORY',
      'VAULT',
      'ALTAR',
      'ponds:Pond',
    ],
  },
}

export function register(api) {
  const { Painter, Terrain } = api.game
  api.registerRoom('ponds:Pond', (level, room) => {
    Painter.fillRect(level, room, Terrain.WALL)
    Painter.fillInset(level, room, 1, Terrain.WATER)
    // The island: a cell in from the water's edge all round, if there is room.
    if (room.width() > 4 && room.height() > 4) {
      Painter.fillInset(level, room, 2, Terrain.HIGH_GRASS)
    }
    room.entrance().setType('REGULAR')
  })
}
