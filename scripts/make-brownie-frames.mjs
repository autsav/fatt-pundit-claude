// One-off: the sizzling-brownie pour (Veo, 192 frames, 1920x1088) → scroll-scrub frames for the home "Sweet" scene.
// Every 2nd frame, cropped to the picture (drops the black side bars; the Veo mark sits inside the right bar),
// written at 1280w and 720w as AVIF (q40, ~31 / 13 KB a frame) plus a WebP set (q50) for browsers without AVIF;
// the page picks one set from its poster <picture>. Source folder is not committed (29 MB).
//   node scripts/make-brownie-frames.mjs [srcDir]
import { readdir, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const SRC = process.argv[2] ?? 'assets/images/brownie-frames';
const OUT = 'public/brownie';
const CROP = { left: 152, top: 0, width: 1612, height: 1088 }; // picture area is x 148..1767 on every frame; 4px inset
const SIZES = [1280, 720];
const STEP = 2;

const files = (await readdir(SRC)).filter((f) => f.endsWith('.webp')).sort();
if (files.length === 0) throw new Error(`no .webp frames in ${SRC}`);
const picked = files.filter((_, i) => i % STEP === 0);

for (const w of SIZES) await mkdir(join(OUT, String(w)), { recursive: true });
let n = 0;
for (const f of picked) {
  n += 1;
  const name = String(n).padStart(3, '0');
  const base = sharp(join(SRC, f)).extract(CROP);
  await Promise.all(SIZES.flatMap((w) => {
    const sized = base.clone().resize({ width: w });
    return [
      sized.clone().avif({ quality: 40, effort: 4 }).toFile(join(OUT, String(w), `${name}.avif`)),
      sized.clone().webp({ quality: 50, effort: 6 }).toFile(join(OUT, String(w), `${name}.webp`)),
    ];
  }));
}
console.log(`${n} frames → ${OUT}/{${SIZES.join(',')}}`);
