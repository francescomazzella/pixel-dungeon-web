# Porting status

A TypeScript + WebGL2 port of [Watabou's Pixel Dungeon](https://github.com/watabou/pixel-dungeon).

**Last updated:** 2026-09-07

---

## Scope

The upstream game is Java/Android and depends on Watabou's own engine library,
[PD-classes](https://github.com/watabou/PD-classes) (the `noosa` scene graph plus
a thin GLES 2.0 wrapper). Both are GPLv3, so this port is too.

| Source                 |   Files |       Lines |
| ---------------------- | ------: | ----------: |
| `PD-classes` — engine  |      66 |      ~7,500 |
| `pixel-dungeon` — game |     505 |     ~60,800 |
| **Total**              | **571** | **~68,300** |

Assets (131 files — sprite sheets, 5 tilesets, bitmap fonts, music and SFX) are
copied verbatim from upstream into `public/assets/`.

## Ground rules

These were settled before any code was written; they are the reason the port can
proceed file-by-file instead of becoming a rewrite.

1. **Hand-port `noosa` onto WebGL2.** No PixiJS, no Canvas2D, no runtime
   dependencies. The engine is only ~7.5k lines and the game calls into it
   constantly, so a faithful engine means the remaining ~61k lines translate
   mechanically rather than being adapted.
2. **Mirror the Java structure 1:1.** Same package layout, file names, class
   names, method names. Every `.ts` file has exactly one upstream `.java`
   counterpart at the matching path, so any file can be diffed against the
   original to find porting bugs, and upstream fixes stay portable.
3. **Preserve the save format.** Persisted classes register under their original
   Java fully-qualified names, so a save written by the Android game loads here.
4. **Input:** pointer/touch (faithful to upstream), plus keyboard and gamepad
   layered on top as a web addition.

### Directory mapping

Java has two roots that both contain a `utils` package, so they stay separate:

```
com/watabou/{noosa,utils,glwrap,...}   ->  src/watabou/{noosa,utils,gl,...}
com/watabou/pixeldungeon/**            ->  src/pixeldungeon/**
(no counterpart)                       ->  src/java/**    Java-semantics shims
```

---

## Progress

Legend: ☐ not started · ◐ in progress · ☑ ported · ✔ ported and exercised at runtime

### Engine — `src/watabou/`

| Package           | Files | Lines | Status | Notes                                                     |
| ----------------- | ----: | ----: | :----: | --------------------------------------------------------- |
| `utils`           |    17 | 1,839 |   ✔    | `BitmapFilm` skipped — unused by the game                 |
| `glwrap` → `gl`   |     9 |   770 |   ✔    | `Framebuffer`/`Renderbuffer` skipped — unused by the game |
| `gltextures`      |     4 |   395 |   ✔    | `Atlas` skipped — unused by the game                      |
| `glscripts`       |     1 |    82 |   ✔    |                                                           |
| `noosa`           |    19 | 3,140 |   ✔    |                                                           |
| `noosa/tweeners`  |     6 |   264 |   ✔    |                                                           |
| `noosa/particles` |     3 |   277 |   ✔    |                                                           |
| `noosa/ui`        |     3 |   248 |   ✔    |                                                           |
| `noosa/audio`     |     2 |   276 |   ✔    | Sample on Web Audio, Music on HTMLAudioElement            |
| `input`           |     2 |   175 |   ✔    |                                                           |

**The engine is fully ported.** Four upstream files are deliberately skipped
(`Atlas`, `Framebuffer`, `Renderbuffer`, `BitmapFilm`) — the game references none
of them.

### Game — `src/pixeldungeon/`

| Package                     | Files | Lines | Status | Notes                           |
| --------------------------- | ----: | ----: | :----: | ------------------------------- |
| _(root)_                    |    15 | 3,200 |   ◐    | 6 of 15 — the leaves; see below |
| `utils`                     |     3 |   241 |   ☑    | Utils, GLog, BArray             |
| `mechanics`                 |     2 |   251 |   ☐    | blocked on `levels/Level`       |
| `actors`                    |     2 |   789 |   ☐    |
| `actors/blobs`              |    15 | 1,610 |   ☐    |
| `actors/buffs`              |    33 | 2,001 |   ☐    |
| `actors/hero`               |     5 | 2,116 |   ☐    |
| `actors/mobs`               |    35 | 5,293 |   ☐    |
| `actors/mobs/npcs`          |    10 | 2,077 |   ☐    |
| `items`                     |    18 | 3,144 |   ☐    |
| `items/armor`               |    11 | 1,151 |   ☐    |
| `items/armor/glyphs`        |    11 |   829 |   ☐    |
| `items/bags`                |     5 |   401 |   ☐    |
| `items/food`                |     6 |   416 |   ☐    |
| `items/keys`                |     4 |   200 |   ☐    |
| `items/potions`             |    13 | 1,051 |   ☐    |
| `items/quest`               |     7 |   533 |   ☐    |
| `items/rings`               |    13 |   982 |   ☐    |
| `items/scrolls`             |    15 | 1,362 |   ☐    |
| `items/wands`               |    14 | 1,816 |   ☐    |
| `items/weapon`              |     1 |   261 |   ☐    |
| `items/weapon/enchantments` |    11 |   699 |   ☐    |
| `items/weapon/melee`        |    12 |   696 |   ☐    |
| `items/weapon/missiles`     |     8 |   732 |   ☐    |
| `levels`                    |    18 | 5,221 |   ◐    | Terrain full; Level core sliced |
| `levels/features`           |     5 |   377 |   ☐    |
| `levels/painters`           |    25 | 2,181 |   ☐    |
| `levels/traps`              |     8 |   396 |   ☐    |
| `plants`                    |     9 |   911 |   ☐    |
| `effects`                   |    27 | 3,397 |   ☐    |
| `effects/particles`         |    19 | 1,334 |   ☐    |
| `sprites`                   |    54 | 4,154 |   ◐    | CharSprite sliced               |
| `scenes`                    |    12 | 3,255 |   ☐    |
| `ui`                        |    29 | 3,628 |   ☐    |
| `windows`                   |    30 | 4,107 |   ☐    |

### Done so far

- Project scaffolding: Vite, TypeScript (strict), Prettier, Vitest.
- `src/java/` — Java-semantics shims (`toInt`, `idiv`, `format`, `Type`), the
  class registry standing in for `Class.forName`, `RectF`, `Bitmap.getPixel`,
  and asset path resolution.
- **`src/watabou/` — the whole engine**: utils, the WebGL2 wrapper, noosa and
  its tweeners/particles/ui, audio, and input.
- `src/pixeldungeon/` — the first layer: `utils` (Utils, GLog, BArray) and the
  six root files with no forward dependencies (Assets, Challenges, Chrome,
  Preferences, ResultDescriptions, Statistics), plus the empty `registry.ts`
  barrel ready to fill.

**Milestone reached:** the engine runs. `src/main.ts` boots a scene exercising
bitmap fonts, nine-patch chrome, a gradient texture, a `TextureFilm` sprite
animation, an `AlphaTweener` fade, additive-blended particles, touch input,
sound effects and looping music — verified in-browser, no console errors.

### Strategy: vertical slice

`Actor`, `Char` and `Level` turned out to sit in one mutually-recursive cluster
whose closure is ~40k lines — most of the game. No ordering ports them with a
green typecheck, so the plan changed (2026-09-07): **port every file in the
cluster at its real path and shape, but implement only the paths the current
milestone needs.** Everything else is an explicit stub.

Current milestone: **a hero walking a generated Sewers level.**

Stubs are deliberately loud rather than plausible defaults, because a forgotten
stub is the main risk of this approach:

- `notPorted( what )` — **throws**. For paths that must not be reached yet.
- `skipped( what )` — warns once, then continues. For per-turn or per-frame
  hooks the slice can safely skip.

`pnpm stubs` lists every one with its file and line. **37 open** as of
2026-09-07. Treat that number as the debt to burn down; it should fall, not
grow, once the slice is walkable.

A file marked ◐ above is present at its real path with its real class shape —
only some method bodies are stubbed.

### Up next

1. `mechanics/ShadowCaster` + `Ballistica` — self-contained now that `Level`
   exists; ShadowCaster is what makes `Level.updateFieldOfView` real.
2. `levels/Room`, `RegularLevel`, `SewerLevel` — actual level generation, which
   turns `Level.create` from a stub into a real dungeon.
3. `DungeonTilemap` + a minimal `GameScene` — draw the generated map.
4. `Hero` movement and `Dungeon.switchLevel`, to make it walkable.

Then burn down the stub list package by package: buffs, mobs, items, sprites.

### Tests

`pnpm test` — 24 tests. `pnpm stubs` — the open-stub ledger. Coverage is deliberately thin and aimed at logic that is
easy to get subtly wrong and cheap to pin down: `Highlighter`'s mask indexing,
the `java/lang` shims (`idiv`, `toInt`, `format`), `Utils.indefinite`'s vowel
rule, and `BArray`'s fill-or-allocate contract. Rendering is verified by running
the demo scene in a browser, not by unit tests.

---

## Porting hazards

Notes accumulated while translating. Read this before porting a new file.

### Integer division

The single most common source of silent bugs. Java `int / int` truncates toward
zero; JS `/` does not. Expressions like `pos / WIDTH`, `HP / 2` and `(a + b) / 2`
are everywhere in the level and combat code.

```java
int x = pos % WIDTH;   int y = pos / WIDTH;   // Java
```

```ts
const x = pos % WIDTH
const y = idiv(pos, WIDTH) // use idiv from @/java/lang
```

`toInt` (truncation toward zero) is _not_ `Math.floor` — they differ for
negatives, which matters for camera offsets and `PointF.floor`.

### Reflection in `Bundle`

Upstream saves polymorphic objects by writing `object.getClass().getName()` and
reloads them with `Class.forName(...).newInstance()`. There is no classpath to
search in JS, so each persisted class ends its module with:

```ts
registerClass('com.watabou.pixeldungeon.items.weapon.melee.Sword', Sword)
```

A module nobody imports is never evaluated, so `src/pixeldungeon/registry.ts`
imports every such module for side effects. **That barrel is the classpath — a
class missing from it silently vanishes from saves.** `Bundle` throws on an
attempt to _store_ an unregistered class, which is how the gap usually surfaces.

### `Class<T>` values

The game passes classes around constantly (`Buff.affect( hero, Burning.class )`,
`Generator.Category.classes`, `belongings.getItem( Gold.class )`). TS constructor
values fill the same role — see `Type<T>` / `NoArgType<T>` in `src/java/lang.ts` —
and `instanceof` covers `Class.isInstance`.

### Overloads

TypeScript cannot overload on parameter _type_ at runtime. Where upstream
overloads on type rather than arity, the port appends a suffix rather than
inventing new names: `Random.Int(max)` / `Random.IntBetween(min, max)`,
`Point.set(x, y)` / `Point.setPoint(p)`. `Bundle.put` is the exception — it
dispatches on the runtime value so ported call sites stay unchanged.

### Fields and methods sharing a name

Java allows `public Camera camera` alongside `public Camera camera()`.
TypeScript does not. **The field keeps the bare name; the method takes a
`get`/`set` prefix.** So far:

| Upstream                                  | Port                                       |
| ----------------------------------------- | ------------------------------------------ |
| `Gizmo.camera` / `camera()`               | `camera` / `getCamera()`                   |
| `Camera.zoom` / `zoom(v)` / `zoom(v,x,y)` | `zoom` / `setZoom(v)` / `setZoomAt(v,x,y)` |
| `Visual.alpha()` / `alpha(v)`             | `alpha()` / `setAlpha(v)`                  |
| `Image.texture` / `texture(tx)`           | `texture` / `setTexture(tx)`               |
| `Game.step` / `step()`                    | `step` / `stepFrame()`                     |

A related case: `Gizmo.remove()` detaches self, while `Group.remove( Gizmo )`
removes a child. An override cannot change arity, so the base method became
`Gizmo.removeSelf()`.

Two exceptions, where the collision crosses an inheritance boundary and renaming
the _method_ would ripple through unrelated classes — there the **field** is
renamed instead:

- `PixelParticle.size` (field) vs the `size()` inherited from `PseudoPixel`
  → the field became `particleSize`.
- `CameraScrollTweener.camera` vs `Gizmo.camera`. In Java the subclass field
  merely _hides_ the parent's; TypeScript collapses them into one property.
  Harmless here (a tweener is never drawn) but the pattern needs watching.

### Adaptations the web forces

Three places where a literal port is impossible. Each is encapsulated so that
calling code stays unchanged.

- **No client-side vertex arrays.** Upstream hands `glVertexAttribPointer` a
  direct `FloatBuffer`. WebGL requires a buffer object, so `VertexBuffer` uploads
  the vertices and `Attribute.vertexPointer` takes a float _offset_ instead of a
  buffer. Contained entirely within `NoosaScript`'s draw methods.
- **Asset loading is async.** `TextureCache.get` is synchronous upstream (assets
  come from the APK) and all 61k lines assume it. `TextureCache.preload` fetches
  and decodes everything up front so `get` can stay synchronous; a `get` for an
  asset that was never preloaded throws rather than returning blank.
- **Shaders stay GLSL ES 1.00.** WebGL2 accepts `attribute`/`varying`/
  `gl_FragColor` when there is no `#version` directive, so every shader source in
  the port is byte-identical to upstream.
- **Pointer events replace the MotionEvent queue.** Upstream drains a frame's
  worth of Android `MotionEvent`s in `update()`; pointer events already arrive
  singly with a stable id, so `Touchscreen` dispatches them as they come. The
  signal's shape is unchanged, including the `null` dispatch standing for
  ACTION_MOVE.
- **Resizing relays out the scene.** Android only resizes on rotation, so
  upstream just records the new size. A browser window changes at any moment and
  `devicePixelRatio` changes with it, so `Game.resize` also refreshes the camera
  projection and rebuilds the scene (debounced) — scenes lay themselves out once,
  in `create()`.
- **Audio needs a user gesture.** Browsers start an AudioContext suspended and
  refuse `HTMLAudioElement.play()` until the page has been interacted with, so
  music started at load is dropped. `audio/context.ts` queues a refused play and
  retries it on the first gesture. Note the listener choice: `pointerdown` does
  _not_ grant user activation, and `Game` calls `preventDefault()` on it, which
  additionally suppresses the compatibility `mousedown`/`click` — so the unlock
  listens on `pointerup`/`mouseup`/`touchend`/`keydown`/`click`.
- **SoundPool and MediaPlayer have no web equivalents.** `Sample` is Web Audio
  (decoded AudioBuffers, capped at upstream's 8 concurrent streams, oldest
  dropped); `Music` is a plain `HTMLAudioElement`. Both keep their singleton
  shape so call sites still read `Sample.INSTANCE.play( ... )`.
- **`Bitmap.getPixel` needs a readback.** An `ImageBitmap` is opaque, so
  `@/java/bitmap` draws it to a canvas once and caches the ImageData. Needed by
  `BitmapText.Font.splitBy` (which finds glyph edges by scanning for a marker
  colour) and by `BitmaskEmitter`.

`Texture.handMade` is dropped: it works around Android bitmap configs that
`GLUtils.texImage2D` mishandles, which has no web analogue.

### org.json defaults

`Bundle`'s getters mirror org.json's `opt*` family, _including_ its quirks: a
missing int reads as `0`, a missing string as `""`, and a missing float as `NaN`
(from `optDouble`). Preserved deliberately rather than "fixed".

### Known upstream bugs

Faithfulness has limits — where upstream would throw, the port cannot silently
produce `NaN` instead. Deviations are commented at the site and listed here.

- `ColorMath.interpolate(p, colors...)` computes its segment from `colors.length`
  rather than `colors.length - 1`, indexing past the end for `p` near 1. Java
  throws; the port clamps to the last colour.
- `Random.chances` reads `chances[i + 1]` unguarded. Unreachable unless every
  weight is zero, where Java throws; the port falls through to its `return 0`.
- `BitmapText.updateVertices` dereferences an unknown character's frame, which
  NPEs in Java; the port skips the glyph.
- `Group.addToBack` indexes `members.get( 0 )` on a possibly empty list, which
  throws in Java; the port falls through to the insert path it clearly intends.
- `BitmaskEmitter` masks `0x000000FF` — the **blue** channel, not alpha, despite
  the comment about transparent images. Kept as-is: PD's transparent pixels are
  fully zero, so both tests agree on every sprite the game actually uses.

### Gotchas that are not bugs

- **`Emitter.autoKill`.** An emitter with no living particles kills itself on its
  very first `update()`. The game always creates emitters on demand and bursts
  immediately, so it never notices; a long-lived emitter created up front must
  set `autoKill = false` or it is dead before its first burst.

---

## Working on the port

```sh
pnpm install
pnpm reference     # clone the upstream Java sources into reference/ (gitignored)
pnpm dev           # Vite dev server
pnpm typecheck
pnpm format
pnpm test
```

The upstream Java lives in `reference/` and is **not** committed — it is the
thing being ported from, kept alongside for line-by-line comparison.
