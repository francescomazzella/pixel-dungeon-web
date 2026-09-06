# Pixel Dungeon Web

A TypeScript + WebGL2 port of [Pixel Dungeon](https://github.com/watabou/pixel-dungeon),
Watabou's traditional roguelike.

This is a faithful port, not a remake: the upstream Java structure is mirrored
file-for-file, and the original save format is preserved. See
[PORTING.md](PORTING.md) for status, ground rules and porting notes.

> **Work in progress.** The engine layer is still being ported; the game is not
> yet playable.

## Running it

```sh
pnpm install
pnpm dev
```

## Credits and licence

Pixel Dungeon was created by **Oleg Dolya (Watabou)** — original game and art,
Copyright (C) 2012-2015. This port carries no new artwork; all assets in
`public/assets/` are his, used under the same licence.

Licensed under the [GNU General Public License v3](LICENSE) or later, as required
by the upstream sources.
