#!/usr/bin/env python3
"""Cut the unit, token, tactical and faction cards out of the Archon card sheet PDFs as web images.

Archon gave permission to show their cards in the army builder. Run from the
army-builder folder with the PDFs in ../archon (needs pdftoppm, Pillow and numpy):

    python3 scripts/extract-card-art.py [path/to/archon] [--only=slug,slug] [--thumbs]

Cards that already have images are skipped unless named with --only. --thumbs
redoes only the tactical and faction thumbnails.

Writes public/cards/units/<slug>-front.webp, <slug>-back.webp,
public/cards/portraits/<slug>.webp and public/cards/tactical/<slug>-front.webp
(art side), <slug>-back.webp (rules side) and public/cards/thumbs/<slug>.webp
(the illustration on a transparent background, without the card's labels) for
tactical and faction cards. Each unit sheet page holds one fold-over
card: the stat side and the upgrade side, one of them printed upside down.
"""

import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
ARCHON = Path(ARGS[0] if ARGS else '../archon')
ONLY = [o for a in sys.argv if a.startswith('--only=') for o in a[7:].split(',')]
THUMBS_ONLY = '--thumbs' in sys.argv
OUT = Path('public/cards')

SHEETS = {
    'T1': 'StarCraft-Terran-P2P-Card-Sheets-A4_EN.pdf',
    'T2': 'StarCraft-Terran-P2P-W2-Card-Sheets-A4_EN.pdf',
    'T3': 'StarCraft-Terran-P2P-W3-Card-Sheets-A4_EN.pdf',
    'T4': 'StarCraft-Terran-P2P-W4-Card-Sheets-A4_EN.pdf',
    'Z1': 'StarCraft-Zerg-P2P-Card-Sheets-A4_EN.pdf',
    'Z2': 'StarCraft-Zerg-P2P-W2-Card-Sheets-A4_EN.pdf',
    'Z3': 'StarCraft-Zerg-P2P-W3-Card-Sheets-A4_EN.pdf',
    'Z4': 'StarCraft-Zerg-P2P-W4-Card-Sheets-A4_EN.pdf',
    'P1': 'StarCraft-Protoss-P2P-Card-Sheets-A4_EN.pdf',
    'P2': 'StarCraft-Protoss-P2P-W2-Card-Sheets-A4_EN-1.pdf',
    'P3': 'StarCraft-Protoss-P2P-W3-Card-Sheets-A4_EN.pdf',
    'P4': 'StarCraft-Protoss-P2P-W4-Card-Sheets-A4_EN.pdf',
}

# slug: (sheet, page). Units and tokens share the same card layout.
UNIT_PAGES = {
    'marine': ('T1', 1), 'marauder': ('T1', 2), 'medic': ('T1', 3),
    'raynor': ('T1', 4), 'point-defense-drone': ('T1', 5),
    'rr-marine': ('T1', 6), 'goliath': ('T1', 7), 'siege-tank': ('T2', 1),
    'nova-stealth': ('T3', 1), 'nova-assault': ('T3', 2),
    'holo-decoy': ('T3', 3), 'sabotage-drone': ('T3', 4),
    'specops-marauder': ('T3', 5), 'raven': ('T3', 6),
    'auto-turret': ('T3', 7), 'firebat': ('T4', 1),
    'hydralisk': ('Z1', 1), 'kerrigan': ('Z1', 2), 'omega-worm': ('Z1', 3),
    'ks-raptor': ('Z1', 4), 'queen': ('Z1', 5), 'roach': ('Z1', 6),
    'corpser': ('Z1', 7), 'roachling': ('Z1', 8), 'vile': ('Z1', 9),
    'zergling': ('Z1', 10), 'raptor': ('Z1', 11), 'swarmling': ('Z1', 12),
    'ravager': ('Z2', 1), 'zagara': ('Z3', 1), 'defiler': ('Z3', 2),
    'vileling': ('Z3', 3), 'bile-launcher': ('Z3', 4), 'stukov': ('Z4', 1),
    'infested-missile-turret': ('Z4', 2), 'inf-trooper': ('Z4', 3),
    'inf-marine': ('Z4', 4),
    'adept': ('P1', 1), 'artanis': ('P1', 2), 'praetor': ('P1', 3),
    'pylon': ('P1', 4), 'sentry': ('P1', 5), 'stalker': ('P1', 6),
    'zealot': ('P1', 7), 'immortal': ('P2', 1), 'zeratul': ('P2', 2),
    'nerazim-w': ('P2', 3), 'tassadar': ('P3', 1), 'twilight-t': ('P3', 2),
    'high-templar': ('P3', 3), 'alarak': ('P4', 1),
    'taldarim-pylon': ('P4', 2), 'slayer': ('P4', 3),
    # P4 pages 4-7 are Tal'darim colour variants of pages 8-11.
    'reaver': ('P4', 8), 'scarab': ('P4', 9), 'solarite-scarab': ('P4', 10),
    'phasing-scarab': ('P4', 11),
}

# slug: (sheet, page, slot). Tactical and faction sheets hold up to four
# fold-over cards turned on their side in a 2 x 2 grid, slot 0-3 reading
# left to right, top to bottom. 'upright' is the single card on T4 page 2.
TACTICAL_PAGES = {
    'barracks': ('T1', 8, 0), 'engineering-bay': ('T1', 8, 1),
    'academy': ('T1', 8, 2), 'terran-armed': ('T1', 8, 3),
    'supply-depot': ('T1', 9, 0), 'orbital-command': ('T1', 9, 1),
    'dropship': ('T1', 9, 2), 'raynors-raiders': ('T1', 9, 3),
    'factory': ('T1', 10, 0), 'armory': ('T1', 10, 1),
    'barracks-tech': ('T1', 10, 2), 'barracks-proxy': ('T1', 10, 3),
    'factory-tech': ('T2', 2, 0), 'nova-covert': ('T3', 8, 0),
    'vanadium': ('T3', 8, 1), 'barracks-reactor': ('T4', 2, 'upright'),
    'overseer': ('Z1', 13, 0), 'hatchery': ('Z1', 13, 1),
    'evo': ('Z1', 13, 2), 'zerg-swarm': ('Z1', 13, 3),
    'hydra-den': ('Z1', 14, 0), 'overlord': ('Z1', 14, 1),
    'malig-creep': ('Z1', 14, 2), 'kerrigans-swarm': ('Z1', 14, 3),
    'lair': ('Z1', 15, 0), 'accel-creep': ('Z1', 15, 1),
    'roach-warren': ('Z1', 15, 2), 'six-pool': ('Z1', 15, 3),
    'spawning-pool': ('Z1', 16, 0), 'cocoon': ('Z2', 2, 0),
    'react-creep': ('Z3', 5, 0), 'zagaras-swarm': ('Z3', 5, 1),
    'defiler-mound': ('Z3', 5, 2), 'heal-path': ('Z4', 5, 0),
    'stukovs-forces': ('Z4', 5, 1), 'weight-pust': ('Z4', 5, 2),
    'hunger-inf': ('Z4', 5, 3), 'inf-barracks': ('Z4', 6, 0),
    'inf-cc': ('Z4', 6, 1), 'hive': ('Z4', 6, 3),
    'gate-chrono': ('P1', 8, 0), 'gateway': ('P1', 8, 1),
    'khalai': ('P1', 8, 2), 'warp-prism': ('P1', 8, 3),
    'nexus-oc': ('P1', 9, 0), 'twilight': ('P1', 9, 1),
    'warp-gate': ('P1', 9, 2), 'daelaam': ('P1', 9, 3),
    'nexus': ('P1', 10, 0), 'observer': ('P1', 10, 1),
    'forge': ('P1', 10, 2), 'power-field': ('P1', 10, 3),
    'nerazim': ('P2', 4, 0), 'void-seeker': ('P2', 4, 1),
    'robo': ('P2', 4, 3), 'templar-caste': ('P3', 4, 0),
    'templar-arch': ('P3', 4, 1), 'taldarim': ('P4', 12, 0),
    'robo-bay': ('P4', 12, 1),
}
# Grid geometry in PDF points: first card's top-left, card step, face size.
GRID_ORIGIN = (47.4, 80.6)
GRID_STEP = (250.0, 357.0)
SIDE_FACE = (250.0, 178.5)
UPRIGHT = (126.0, 92.9, 304.5, 342.7, 483.0)
TACTICAL_WIDTH = 720
# Thumbnail: the illustration band of the art side, as fractions of its height:
# below the name banner, above the UNIQUE / race labels.
THUMB_BAND = (0.165, 0.79)
# Card furniture inside the band, as fractions of the art side (x0, y0, x1, y1),
# painted over before the background is removed: the category label (TACTICAL
# CARD, FACTION CARD, ...), the bar under the name banner, the frame line on the
# left, the UNIQUE label and the race and faction labels.
THUMB_FURNITURE = (
    (0.58, 0.16, 1.0, 0.218),
    (0.0, 0.16, 1.0, 0.188),
    (0.0, 0.16, 0.45, 0.2),
    (0.0, 0.16, 0.035, 0.8),
    (0.0, 0.78, 0.3, 0.8),
    (0.66, 0.745, 1.0, 0.8),
)
THUMB_WIDTH = 400
THUMB_PAD = 6
# The card background is light grey with a faint hex pattern: light and nearly colourless.
BG_MIN = 196
BG_SPREAD = 22

DPI = 300
SCALE = DPI / 72
# The fold-over card in PDF points: same place on every unit sheet page.
CARD = (67.66, 117.33, 526.9, 723.4)
FACE_WIDTH = 1280
QUALITY = 78
# Portrait: the miniature photo on the left of the stat side, as fractions.
PORTRAIT = (0.0, 0.19, 0.215, 0.61)
PORTRAIT_SIZE = (232, 300)


def render(pdf: Path, page: int, tmp: Path) -> Image.Image:
    base = tmp / 'page'
    subprocess.run(
        ['pdftoppm', '-r', str(DPI), '-png', '-f', str(page), '-l', str(page),
         '-singlefile', str(pdf), str(base)],
        check=True,
    )
    return Image.open(f'{base}.png').convert('RGB')


def upgrade_side_on_top(pdf: Path, page: int) -> bool:
    """True when the UPGRADE side is the upside-down top half of the page."""
    out = subprocess.run(
        ['pdftotext', '-f', str(page), '-l', str(page), '-bbox', str(pdf), '-'],
        capture_output=True, text=True, check=True,
    ).stdout
    for line in out.splitlines():
        if '>UPGRADE</word>' in line:
            y = float(line.split('yMin="')[1].split('"')[0])
            return y < 420
    raise ValueError(f'No UPGRADE label on {pdf.name} page {page}')


def save(image: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, 'WEBP', quality=QUALITY, method=6)


def tactical_faces(im: Image.Image, slot: int | str) -> tuple[Image.Image, Image.Image]:
    """Return the (art, text) faces of a tactical or faction card, upright."""
    if slot == 'upright':
        x0, y0, mid, y1, x1 = (round(v * SCALE) for v in UPRIGHT)
        return im.crop((mid, y0, x1, y1)), im.crop((x0, y0, mid, y1))
    col, row = int(slot) % 2, int(slot) // 2
    x0 = GRID_ORIGIN[0] + col * GRID_STEP[0]
    y0 = GRID_ORIGIN[1] + row * GRID_STEP[1]
    w, h = SIDE_FACE
    faces = []
    for top in (y0, y0 + h):
        box = (round(x0 * SCALE), round(top * SCALE),
               round((x0 + w) * SCALE), round((top + h) * SCALE))
        faces.append(im.crop(box).rotate(-90, expand=True))
    return faces[0], faces[1]


def thumbnail(art: Image.Image) -> Image.Image:
    """The illustration of an art side, cut free from the light card background."""
    w, h = art.size
    art = art.copy()
    # Paint the labels over with the background colour so they are removed with it.
    for x0, y0, x1, y1 in THUMB_FURNITURE:
        ImageDraw.Draw(art).rectangle(
            (round(x0 * w), round(y0 * h), round(x1 * w), round(y1 * h)), fill=(230, 230, 230))
    band = art.crop((0, round(THUMB_BAND[0] * h), w, round(THUMB_BAND[1] * h)))
    rgb = np.asarray(band).astype(np.int16)
    light = (rgb.min(axis=2) >= BG_MIN) & (np.ptp(rgb, axis=2) <= BG_SPREAD)
    # Background is the light area reachable from the edges: flood fill the
    # light mask from every edge pixel, so light parts inside the art stay.
    mask = Image.fromarray(np.where(light, 255, 0).astype(np.uint8))
    draw = ImageDraw.Draw(mask)
    bh, bw = light.shape
    edge = [(x, 0) for x in range(bw)] + [(x, bh - 1) for x in range(bw)]
    edge += [(0, y) for y in range(bh)] + [(bw - 1, y) for y in range(bh)]
    for point in edge:
        if mask.getpixel(point) == 255:
            ImageDraw.floodfill(mask, point, 128)
    background = np.asarray(mask) == 128
    # Soft edge: a slight blur of the mask, then fade light fringe pixels.
    alpha = 255 - np.asarray(Image.fromarray(
        np.where(background, 255, 0).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)))
    near = np.asarray(Image.fromarray(np.where(background, 255, 0).astype(np.uint8))
                      .filter(ImageFilter.MaxFilter(5))) > 0
    fringe = np.clip((235 - rgb.min(axis=2)) * 255 // 70, 0, 255)
    alpha = np.where(near, np.minimum(alpha, fringe), alpha).astype(np.uint8)
    out = band.convert('RGBA')
    out.putalpha(Image.fromarray(alpha))
    # Trim to the illustration; the erosion keeps stray specks of pattern out of the box.
    box = (Image.fromarray(np.where(alpha > 24, 255, 0).astype(np.uint8))
           .filter(ImageFilter.MinFilter(5)).getbbox())
    if box:
        out = out.crop(box)
    scale = min(THUMB_WIDTH / out.width, 1.0) if out.width >= out.height else min(THUMB_WIDTH / out.height, 1.0)
    out = out.resize((round(out.width * scale), round(out.height * scale)), Image.LANCZOS)
    padded = Image.new('RGBA', (out.width + 2 * THUMB_PAD, out.height + 2 * THUMB_PAD), (0, 0, 0, 0))
    padded.paste(out, (THUMB_PAD, THUMB_PAD))
    return padded


def main() -> None:
    with tempfile.TemporaryDirectory() as tmp_dir:
        tmp = Path(tmp_dir)
        for slug, (sheet, page, slot) in TACTICAL_PAGES.items():
            if ONLY and slug not in ONLY:
                continue
            if (OUT / 'thumbs' / f'{slug}.webp').exists() and not ONLY and not THUMBS_ONLY:
                continue
            im = render(ARCHON / SHEETS[sheet], page, tmp)
            art, text = tactical_faces(im, slot)
            save(thumbnail(art), OUT / 'thumbs' / f'{slug}.webp')
            if THUMBS_ONLY:
                print(slug)
                continue
            for name, face in (('front', art), ('back', text)):
                height = round(face.height * TACTICAL_WIDTH / face.width)
                face = face.resize((TACTICAL_WIDTH, height), Image.LANCZOS)
                save(face, OUT / 'tactical' / f'{slug}-{name}.webp')
            print(slug)
        for slug, (sheet, page) in UNIT_PAGES.items():
            if THUMBS_ONLY or (ONLY and slug not in ONLY):
                continue
            if (OUT / 'portraits' / f'{slug}.webp').exists() and not ONLY:
                continue
            pdf = ARCHON / SHEETS[sheet]
            im = render(pdf, page, tmp)
            x0, y0, x1, y1 = (round(v * SCALE) for v in CARD)
            mid = (y0 + y1) // 2
            top = im.crop((x0, y0, x1, mid)).rotate(180)
            bottom = im.crop((x0, mid, x1, y1))
            if upgrade_side_on_top(pdf, page):
                front, back = bottom, top
            else:
                front, back = top, bottom
            height = round(front.height * FACE_WIDTH / front.width)
            for name, face in (('front', front), ('back', back)):
                face = face.resize((FACE_WIDTH, height), Image.LANCZOS)
                save(face, OUT / 'units' / f'{slug}-{name}.webp')
            w, h = front.size
            px0, py0, px1, py1 = PORTRAIT
            portrait = front.crop(
                (round(px0 * w), round(py0 * h), round(px1 * w), round(py1 * h))
            ).resize(PORTRAIT_SIZE, Image.LANCZOS)
            save(portrait, OUT / 'portraits' / f'{slug}.webp')
            print(slug)


if __name__ == '__main__':
    main()
