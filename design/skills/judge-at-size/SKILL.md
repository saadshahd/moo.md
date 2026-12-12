---
name: judge-at-size
description: Judge an output on the render people see, at the size they see it, never on its source. Use when checking an icon, color, contrast, spacing or hierarchy that ships scaled, blended or beside other things.
---

1. Name the use: the rendered size, the density, the real background in each appearance, and the neighbours it sits beside.
2. Render the output as the real build or export produces it, not the source file, vector or token.
3. Measure on the rendered pixels: stroke width, gaps at their closest approach, the contrast of each foreground over whatever is really behind it, and which element stands out when blurred or in greyscale.
4. Set each measurement beside the same measurement of the host set (the family it joins, such as an icon set) or its neighbours at that size; take the target from them, not from a rule written in source units.
5. Look at it without its label. Name the most plausible competing reading; if one exists, the glyph needs its label or a redraw.
6. Report measured value, target and size. Change the source only after, then render and measure again.

Rendered pixels over source values: units scale, colors blend, and a shape can pass every number in the source and still be misread on screen.

## Check

Each reported value names the size and background it was measured at. A value taken from source alone is marked unmeasured. After a fix the same measurement is repeated and reported.
