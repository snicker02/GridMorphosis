# Grid Morphosis

**Live:** https://snicker02.github.io/GridMorphosis/

Morphing tessellations. A radial star or a linear lattice of tiles whose edges bend into 31 interlocking profiles (interlock, dovetail, greek, cog, castle, petal, sine and more). Every edge is shared by two tiles and bends the same way for both, so the tiles always fit together.

Inspired by the work of Miki Imura.

## Use

- **Edges**: the edge profile (Topology), how far it bends (Morphing) and where along the edge it sits (Phase).
- **Structure**: Radial star or Linear grid, Symmetry (3–16), Scale, Depth (grow or shrink tiles away from the center) and the center offset.
- **Look**: fill (solid, linear / radial gradient, iterative color / mono, lines only), background, ink and three tile colors, line weight, variable ink and 3D bevel.
- **Motion**: Flow animates the phase (Space toggles it); Ping pong runs it back and forth; Speed. Video loop sets the length and frame rate of recorded loops.
- **View**: drag to move the center; wheel or pinch to scale; two fingers move the center; double-click or double-tap re-centers.
- **Export** (top bar): PNG / JPG / WebP at any size, plus **Record loop · MP4 / WebM**, a seamless back-and-forth phase loop.
- **Presets**: built-in looks, and save / load your own as .json (this replaces the old cloud "Saved states").
- **Shelf**: send the picture to the other snicker02 apps.

Desktop uses snicker-kit (section rail, floating palettes, search, starred strip); phones get the docked view with a tab per section.

## Changelog

- **4.3.0**: moved onto snicker-kit and the shared snicker02 standard (themes, export names, shelf, phone layout, analytics). Firebase and Tailwind removed; no external dependencies besides the shared site scripts.
  - Fixed: the castle profile drew a flat line (a float test never matched); cog lost its 4th tooth (float loop).
  - Fixed: Symmetry 2 collapsed every tile to a line; the minimum is now 3.
  - Fixed: negative Depth folded far tiles back over the center; it now shrinks them toward a rim.
  - Fixed: the linear grid left gaps at the edges at high Symmetry; it now covers the whole picture.
  - Fixed: Flow and Ping pong jumped when switched or after moving the Phase slider; Flow now runs at the same speed on any refresh rate.
  - Fixed: crisp on high-DPI screens; exports re-render at the picked size instead of copying the screen.
  - Faster: the 3D bevel is drawn in one pass over the whole lattice (about 20× faster at small scales), and tiny tiles are skipped.
  - Fixed: the duplicate recording functions, the Tailwind `@apply` styles that never applied, and saved states that restored the wrong values.
  - Diamond is now its own profile (it was the same as Chevron).

## License

MIT — Copyright (c) 2026 Brad Stefanov (snicker02). Created with help from Claude AI.
