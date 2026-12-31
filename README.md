# Pixel Dungeon Web

A TypeScript + WebGL2 port of [Pixel Dungeon](https://github.com/watabou/pixel-dungeon),
Watabou's traditional roguelike.

This is a faithful port, not a remake: the upstream Java structure is mirrored
file-for-file, and the original save format is preserved. See
[PORTING.md](PORTING.md) for status, ground rules and porting notes.

The port of 1.9.1 is complete and playable (tag `v1.9.1-port`). Since then it
has grown web features of its own -- keyboard play, fullscreen, saves that
survive closing the page, export to a file and can sync through one, seeded
runs (`?seed=`), replays of every run to watch and share, a daily challenge,
offline play and install -- and its content is data that players can mod:
see [MODDING.md](MODDING.md), in JSON, JavaScript or TypeScript.

## Running it

```sh
pnpm install
pnpm dev
```

## Publishing it

[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) checks every
push and pull request (format, tests, the example mods, the build). A version
tag also publishes the build to GitHub Pages:

```sh
git tag v1.0.0 && git push origin main v1.0.0
```

It can be run by hand too (Actions, Deploy, Run workflow). Once, beforehand:
Settings, Pages, Source: **GitHub Actions**. The game then plays at
`https://<owner>.github.io/pixel-dungeon-web/`. Tags made before the workflow
existed (`v1.9.1-port`) publish nothing.

## Credits and licence

Pixel Dungeon was created by **Oleg Dolya (Watabou)** — original game and art,
Copyright (C) 2012-2015. This port carries no new artwork; all assets in
`public/assets/` are his, used under the same licence.

Licensed under the [GNU General Public License v3](LICENSE) or later, as required
by the upstream sources.
