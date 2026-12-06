# vesper-landing

The landing page design, ported from the Vesper concept (MIT, see `LICENSE-vesper.txt`).

- Fully namespaced: classes are `vesper-*`, custom properties are `--vesper-*` (`--vesper-primary`, `--vesper-rose`, ...).
  The palette lives in the `:root {}` block at the top of `vesper.css`.
- Does not depend on, or modify, `app/globals.css`. Element resets are scoped to `.vesper-root`.
- Fonts (Crimson Pro, Albert Sans; OFL, see `fonts/`) use `--vesper-font-sans` / `--vesper-font-serif`
  and are applied on the landing wrapper, not on `<html>`.
- All copy and demo data lives in `content.ts`.
- Extra dependencies: `@number-flow/react`, `motion`.
