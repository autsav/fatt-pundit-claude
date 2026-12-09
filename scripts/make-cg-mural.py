"""One-off: Covent Garden's brick-wall mural with our Pundit tiger head painted where the old tiger was.

Run:  python3 -I scripts/make-cg-mural.py
In:   src/assets/images/covent-garden/source/mural-wall.webp (the real wall, 1920x1289)
      src/assets/images/brand/tiger-head-left.png (black ink on transparent)
Out:  src/assets/images/covent-garden/mural-pundit.jpg

1. Clear the old mural: rebuild columns x 420-1470 from the clean side strips (whole columns, so brick
   courses and the grey/white stripe stay level), seams feathered over 40px.
2. Paint the tiger in black and white: a white-paint ground inside the head's outline, black ink on top, both multiplied by
   the brick's light so mortar shows through, and chipped where the brick is darkest.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'src/assets/images/covent-garden/source/mural-wall.webp'
ART = ROOT / 'src/assets/images/brand/tiger-head-left.png'
OUT = ROOT / 'src/assets/images/covent-garden/mural-pundit.jpg'

HOLE = (380, 1490)     # old mural columns (with margin)
MARK = (1760, 1130)    # source has a small sparkle mark in its bottom-right corner: use no columns right of x 1760, and patch it
FEATHER = 40
ART_W = 1050           # the old mural's width on the photo (x ~420-1470)
ART_BOTTOM = 1180      # the old mural's chin line; like the old one, the turban runs off the top of the photo
CLOSE = 15             # px to bridge gaps in the ragged edge (fur, whiskers, fringe) before filling the head
PAINT_WHITE = np.array([238, 230, 214], dtype=np.float32)  # warm wall-paint white, like the old mural's
PAINT_BLACK = np.array([26, 23, 20], dtype=np.float32)     # ink-deep: black-and-white, as the old mural was painted


def box_blur(a: np.ndarray, rx: int, ry: int) -> np.ndarray:
    """Mean over a (2ry+1)x(2rx+1) window, edges clamped (cumsum, any channel count)."""
    p = np.pad(a, ((ry + 1, ry), (rx + 1, rx), (0, 0)), mode='edge')
    c = p.cumsum(0).cumsum(1)
    h, w = a.shape[:2]
    s = c[2 * ry + 1:2 * ry + 1 + h, 2 * rx + 1:2 * rx + 1 + w] - c[:h, 2 * rx + 1:2 * rx + 1 + w] - c[2 * ry + 1:2 * ry + 1 + h, :w] + c[:h, :w]
    return s / ((2 * rx + 1) * (2 * ry + 1))


def match_tone(fill: np.ndarray, left_edge: np.ndarray, right_edge: np.ndarray) -> np.ndarray:
    """Re-light the copied brick so its local average runs smoothly from the wall left of the hole to the wall right
    of it: hides the brightness steps where mirrored strips meet, keeps the brick detail."""
    h, w, _ = fill.shape
    lm = box_blur(left_edge.astype(np.float32), 30, 40).mean(1)     # rows x 3
    rm = box_blur(right_edge.astype(np.float32), 30, 40).mean(1)
    t = np.linspace(0, 1, w, dtype=np.float32)[None, :, None]
    target = lm[:, None, :] * (1 - t) + rm[:, None, :] * t
    local = box_blur(fill, 90, 40)
    return fill * (target / np.maximum(local, 1))


def clean_wall(wall: np.ndarray) -> np.ndarray:
    h, w, _ = wall.shape
    left, right = wall[:, :HOLE[0]], wall[:, HOLE[1]:MARK[0]]
    strip = np.concatenate([left, right[:, ::-1]], axis=1)          # clean brick, mirrored for variety
    hole_w = HOLE[1] - HOLE[0]
    reps = -(-hole_w // strip.shape[1]) + 1
    fill = np.concatenate([strip, strip[:, ::-1]] * reps, axis=1)[:, :hole_w].astype(np.float32)
    fill = match_tone(fill, wall[:, HOLE[0] - 60:HOLE[0]], wall[:, HOLE[1]:HOLE[1] + 60])
    out = wall.copy()
    # feathered blend: 0 at the hole edges -> 1 inside
    ramp = np.ones(hole_w, dtype=np.float32)
    ramp[:FEATHER] = np.linspace(0, 1, FEATHER)
    ramp[-FEATHER:] = np.linspace(1, 0, FEATHER)
    ramp = ramp[None, :, None]
    seg = wall[:, HOLE[0]:HOLE[1]].astype(np.float32)
    out[:, HOLE[0]:HOLE[1]] = np.clip(seg * (1 - ramp) + fill * ramp, 0, 255).astype(np.uint8)
    # the feathered edge still shows a sliver of old paint; cover the edges with fill outright inside the hole
    inner = slice(HOLE[0] + FEATHER // 2, HOLE[1] - FEATHER // 2)
    out[:, inner] = np.clip(fill[:, FEATHER // 2: hole_w - FEATHER // 2], 0, 255).astype(np.uint8)
    # patch the corner mark with brick from the same rows further left (keeps courses level)
    mw = w - MARK[0]
    out[MARK[1]:, MARK[0]:] = out[MARK[1]:, MARK[0] - mw - 300:MARK[0] - 300]
    return out


def stamp_masks(stamp: Image.Image) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Ink alpha, the filled silhouette (ink + everything it encloses), ink colour."""
    a = np.asarray(stamp.getchannel('A'), dtype=np.float32) / 255
    ink = (a > 0.5).astype(np.uint8) * 255
    # silhouette = not reachable from the outside through transparent pixels
    pad = CLOSE * 2                                                    # clear margin so the flood can go all round
    sil = Image.fromarray(np.pad(ink, pad)).convert('L')
    sil = sil.filter(ImageFilter.MaxFilter(CLOSE))                     # bridge gaps in the ragged edge
    ImageDraw.floodfill(sil, (0, 0), 128)
    enclosed = np.asarray(sil) != 128
    # The chin and jaw end in open fur, so the flood leaks in there and the mouth loses its white ground. Also fill
    # each row solid between its first and last (closed) ink pixel: a head is solid side to side, as the old mural was.
    closed = np.asarray(sil) == 255
    cols = np.arange(closed.shape[1])
    first = np.where(closed.any(1), closed.argmax(1), closed.shape[1])
    last = np.where(closed.any(1), closed.shape[1] - 1 - closed[:, ::-1].argmax(1), -1)
    rows = (cols[None, :] >= first[:, None]) & (cols[None, :] <= last[:, None])
    filled = Image.fromarray(((enclosed | rows) * 255).astype(np.uint8))
    filled = filled.filter(ImageFilter.MinFilter(CLOSE))               # pull the edge back to the ink
    silhouette = np.asarray(filled.filter(ImageFilter.GaussianBlur(1.5)), dtype=np.float32)[pad:-pad, pad:-pad] / 255
    rgb = np.asarray(stamp.convert('RGB'), dtype=np.float32)
    return a, silhouette, rgb


def main() -> None:
    wall = np.asarray(Image.open(SRC).convert('RGB'))
    h, w, _ = wall.shape
    clean = clean_wall(wall)

    stamp = Image.open(ART).convert('RGBA')
    stamp = stamp.crop(stamp.getchannel('A').getbbox())                # trim to the ink, so width and chin line are exact
    sw = ART_W
    sh = round(stamp.height * ART_W / stamp.width)
    stamp = stamp.resize((sw, sh), Image.LANCZOS)
    ink_a, sil_a, _ = stamp_masks(stamp)
    top = max(0, sh - ART_BOTTOM)                                      # rows that fall above the photo
    ink_a, sil_a = ink_a[top:], sil_a[top:]
    y0 = ART_BOTTOM - sh + top

    x0 = (HOLE[0] + HOLE[1]) // 2 - sw // 2
    region = clean[y0:ART_BOTTOM, x0:x0 + sw].astype(np.float32)

    # brick light: luminance of the clean wall, normalised -> multiply factor (mortar and brick edges show through)
    lum = region @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    lo, hi = np.percentile(lum, 5), np.percentile(lum, 95)
    n = np.clip((lum - lo) / max(hi - lo, 1), 0, 1)
    light = (0.72 + 0.36 * n)[..., None]
    # chipped paint where the brick is darkest (deep mortar and pits), plus a little grain
    rng = np.random.default_rng(7)
    grain = rng.random(lum.shape, dtype=np.float32)
    chip = np.where(n < 0.025, 0.55, 1.0) * np.where(grain < 0.015, 0.6, 1.0)

    white = np.clip(PAINT_WHITE * light, 0, 255)
    ink = np.clip(PAINT_BLACK * light, 0, 255)
    a_white = (sil_a * chip * 0.96)[..., None]
    a_ink = (ink_a * chip)[..., None]
    painted = region * (1 - a_white) + white * a_white
    painted = painted * (1 - a_ink) + ink * a_ink
    clean[y0:ART_BOTTOM, x0:x0 + sw] = np.clip(painted, 0, 255).astype(np.uint8)

    Image.fromarray(clean).save(OUT, quality=82, optimize=True, progressive=True)
    print(f'wrote {OUT.relative_to(ROOT)} ({w}x{h})')


if __name__ == '__main__':
    main()
