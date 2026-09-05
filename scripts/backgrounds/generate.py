#!/usr/bin/env python3
"""Generate the two glow backgrounds (I-014) from the board's four lava blobs.

Usage (macOS, no extra dependency):
  python3 scripts/backgrounds/generate.py            # writes glow-dark.svg / glow-light.svg next to this file
  qlmanage -t -s 1120 -o scripts/backgrounds scripts/backgrounds/glow-dark.svg scripts/backgrounds/glow-light.svg
  sips -s format jpeg -s formatOptions 82 scripts/backgrounds/glow-dark.svg.png  --out assets/backgrounds/glow-dark.jpg
  sips -s format jpeg -s formatOptions 82 scripts/backgrounds/glow-light.svg.png --out assets/backgrounds/glow-light.jpg

The canvas is the board's 393 × 560 top region at 2× (786 × 1120); the bottom half fades to the page ground
(#000000 dark, #FFFFFF light) so the image dissolves into `c.bg` with no edge. Light mode uses deeper tints:
near-white gradients band in 8-bit, deeper colours keep the steps smooth. Quality 85 JPEG.
"""
from pathlib import Path

# NOTE (2026-09-05): `assets/backgrounds/app-light.jpg` is NOT produced by this script any more — the user asked for a
# generated light equivalent, so it comes from Higgsfield (model nano_banana_2, job a723dea0-55ef-4cf9-9665-25f5f6acf3db),
# centre-cropped to 786 × 1704 and saved at JPEG quality 88 with `sips`. `app-dark.jpg` (2026-09-05, later) likewise comes
# from Higgsfield (job e1877a57-d31c-4f8c-af27-5bf9bd294ef9), prompted with the palette tokens and the user's reference in
# `design/reference/app-dark-user-reference.jpg`; FULL_DARK below stays as the reproducible fallback.

W, H = 786, 1120
# Second iteration (2026-09-05): the user wanted a smoother wash, not distinct blobs — four very wide, heavily
# blurred gradients that overlap into one mesh, with a bottom fade into the page ground.
DARK = [  # cx, cy (fractions of the canvas), radius px, rgb, opacity
    (0.15, 0.10, 760, (120, 150, 235), 0.62),
    (0.95, 0.05, 700, (235, 150, 235), 0.50),
    (0.55, 0.55, 760, (100, 190, 200), 0.40),
    (1.00, 0.75, 640, (230, 140, 190), 0.40),
]
LIGHT = [
    (0.15, 0.10, 760, (120, 168, 255), 0.55),
    (0.95, 0.05, 700, (238, 168, 255), 0.50),
    (0.55, 0.55, 760, (110, 205, 210), 0.40),
    (1.00, 0.75, 640, (236, 158, 214), 0.42),
]
BLUR = 120

# Full-screen app background (J-001, 2026-09-05): 393 × 852 at 2×, one smooth wash with no bottom edge —
# the whole app draws on top of it. A 3 % fractal-noise grain breaks 8-bit banding on OLED.
FULL_W, FULL_H = 786, 1704
FULL_DARK = [
    (0.10, 0.06, 900, (110, 140, 235), 0.60),
    (0.98, 0.02, 820, (230, 140, 235), 0.50),
    (0.60, 0.42, 900, (90, 180, 200), 0.30),
    (0.05, 0.75, 800, (120, 120, 220), 0.16),
    (1.00, 0.95, 760, (220, 130, 180), 0.16),
]
FULL_LIGHT = [
    (0.10, 0.06, 900, (120, 168, 255), 0.55),
    (0.98, 0.02, 820, (238, 168, 255), 0.50),
    (0.60, 0.42, 900, (110, 205, 210), 0.32),
    (0.05, 0.75, 800, (150, 170, 255), 0.18),
    (1.00, 0.95, 760, (236, 158, 214), 0.18),
]


def svg_full(bg: str, blobs, grain: float) -> str:
    grads, rects = [], []
    for i, (fx, fy, rad, (r, g, b), op) in enumerate(blobs):
        grads.append(
            f'<radialGradient id="g{i}" cx="{fx * FULL_W}" cy="{fy * FULL_H}" r="{rad}" gradientUnits="userSpaceOnUse">'
            f'<stop offset="0" stop-color="rgb({r},{g},{b})" stop-opacity="{op:.2f}"/>'
            f'<stop offset="0.5" stop-color="rgb({r},{g},{b})" stop-opacity="{op * 0.5:.2f}"/>'
            f'<stop offset="1" stop-color="rgb({r},{g},{b})" stop-opacity="0"/></radialGradient>'
        )
        rects.append(f'<rect width="{FULL_W}" height="{FULL_H}" fill="url(#g{i})"/>')
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{FULL_W}" height="{FULL_H}" viewBox="0 0 {FULL_W} {FULL_H}">'
        f'<defs>{"".join(grads)}'
        f'<filter id="blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="140"/></filter>'
        f'<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" stitchTiles="stitch"/>'
        f'<feColorMatrix type="saturate" values="0"/></filter></defs>'
        f'<rect width="{FULL_W}" height="{FULL_H}" fill="{bg}"/><g filter="url(#blur)">{"".join(rects)}</g>'
        f'<rect width="{FULL_W}" height="{FULL_H}" filter="url(#grain)" opacity="{grain}"/></svg>'
    )

def svg(bg: str, blobs) -> str:
    grads, rects = [], []
    for i, (fx, fy, rad, (r, g, b), op) in enumerate(blobs):
        grads.append(
            f'<radialGradient id="g{i}" cx="{fx * W}" cy="{fy * H}" r="{rad}" gradientUnits="userSpaceOnUse">'
            f'<stop offset="0" stop-color="rgb({r},{g},{b})" stop-opacity="{op:.2f}"/>'
            f'<stop offset="0.55" stop-color="rgb({r},{g},{b})" stop-opacity="{op * 0.45:.2f}"/>'
            f'<stop offset="1" stop-color="rgb({r},{g},{b})" stop-opacity="0"/></radialGradient>'
        )
        rects.append(f'<rect width="{W}" height="{H}" fill="url(#g{i})"/>')
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">'
        f'<defs>{"".join(grads)}'
        f'<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0.45" stop-color="{bg}" stop-opacity="0"/>'
        f'<stop offset="0.8" stop-color="{bg}" stop-opacity="0.9"/><stop offset="1" stop-color="{bg}" stop-opacity="1"/></linearGradient>'
        f'<filter id="blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="{BLUR}"/></filter></defs>'
        f'<rect width="{W}" height="{H}" fill="{bg}"/><g filter="url(#blur)">{"".join(rects)}</g>'
        f'<rect width="{W}" height="{H}" fill="url(#fade)"/></svg>'
    )


if __name__ == "__main__":
    here = Path(__file__).parent
    (here / "glow-dark.svg").write_text(svg("#000000", DARK))
    (here / "glow-light.svg").write_text(svg("#FFFFFF", LIGHT))
    (here / "app-dark.svg").write_text(svg_full("#000000", FULL_DARK, 0.035))
    (here / "app-light.svg").write_text(svg_full("#FFFFFF", FULL_LIGHT, 0.03))
    print("wrote glow-{dark,light}.svg and app-{dark,light}.svg (render: qlmanage -t -s 1704 …, sips quality 88)")
