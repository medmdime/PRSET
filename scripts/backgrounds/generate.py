#!/usr/bin/env python3
"""Generate the two glow backgrounds (I-014) from the board's four lava blobs.

Usage (macOS, no extra dependency):
  python3 scripts/backgrounds/generate.py            # writes glow-dark.svg / glow-light.svg next to this file
  qlmanage -t -s 1120 -o scripts/backgrounds scripts/backgrounds/glow-dark.svg scripts/backgrounds/glow-light.svg
  sips -s format jpeg -s formatOptions 82 scripts/backgrounds/glow-dark.svg.png  --out assets/backgrounds/glow-dark.jpg
  sips -s format jpeg -s formatOptions 82 scripts/backgrounds/glow-light.svg.png --out assets/backgrounds/glow-light.jpg

The canvas is the board's 393 × 560 top region at 2× (786 × 1120); the bottom half fades to the page ground
(#000000 dark, #FFFFFF light) so the image dissolves into `c.bg` with no edge. Light mode uses deeper tints:
near-white gradients band in 8-bit, deeper colours keep the steps smooth.
"""
from pathlib import Path

W, H = 786, 1120
DARK = [  # cx, cy (fractions), radius px, rgb, opacity — board blobs A…D brought into the visible region
    (0.30, 0.22, 430, (150, 196, 255), 0.57),
    (0.98, 0.32, 390, (248, 196, 255), 0.54),
    (0.30, 0.86, 410, (133, 218, 220), 0.46),
    (0.84, 0.92, 450, (240, 182, 224), 0.49),
]
LIGHT = [
    (0.30, 0.22, 430, (120, 168, 255), 0.55),
    (0.98, 0.32, 390, (238, 168, 255), 0.50),
    (0.30, 0.86, 410, (96, 204, 208), 0.45),
    (0.84, 0.92, 450, (236, 158, 214), 0.50),
]


def svg(bg: str, blobs) -> str:
    grads, rects = [], []
    for i, (fx, fy, rad, (r, g, b), op) in enumerate(blobs):
        grads.append(
            f'<radialGradient id="g{i}" cx="{fx * W}" cy="{fy * H}" r="{rad}" gradientUnits="userSpaceOnUse">'
            f'<stop offset="0" stop-color="rgb({r},{g},{b})" stop-opacity="{op:.2f}"/>'
            f'<stop offset="0.72" stop-color="rgb({r},{g},{b})" stop-opacity="0"/></radialGradient>'
        )
        rects.append(f'<rect width="{W}" height="{H}" fill="url(#g{i})"/>')
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">'
        f'<defs>{"".join(grads)}'
        f'<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0.5" stop-color="{bg}" stop-opacity="0"/>'
        f'<stop offset="0.8" stop-color="{bg}" stop-opacity="0.85"/><stop offset="1" stop-color="{bg}" stop-opacity="1"/></linearGradient>'
        f'<filter id="blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="60"/></filter></defs>'
        f'<rect width="{W}" height="{H}" fill="{bg}"/><g filter="url(#blur)">{"".join(rects)}</g>'
        f'<rect width="{W}" height="{H}" fill="url(#fade)"/></svg>'
    )


if __name__ == "__main__":
    here = Path(__file__).parent
    (here / "glow-dark.svg").write_text(svg("#000000", DARK))
    (here / "glow-light.svg").write_text(svg("#FFFFFF", LIGHT))
    print("wrote glow-dark.svg and glow-light.svg")
