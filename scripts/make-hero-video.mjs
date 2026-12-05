// Edit + encode the AI-animated hero loop. Usage: node scripts/make-hero-video.mjs [clipsDir]
// Order comes from src/data/hero-video.json. Needs ffmpeg (Homebrew path below or on PATH).
import { readFileSync, writeFileSync, mkdtempSync, rmSync, statSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const FFMPEG = existsSync('/opt/homebrew/bin/ffmpeg') ? '/opt/homebrew/bin/ffmpeg' : 'ffmpeg';
const root = new URL('..', import.meta.url).pathname;
const dir = process.argv[2] ?? '/private/tmp/claude-502/s/788202883622/scratchpad/clips/out';
const manifestUrl = new URL('../src/data/hero-video.json', import.meta.url);
const manifest = JSON.parse(readFileSync(manifestUrl, 'utf8'));

const SKIP = 0.3; // drop each clip's first 0.3 s
const LEN = 2.8; // kept per clip
const XF = 0.5; // dissolve
const FPS = 30;

const byId = Object.fromEntries(manifest.clips.map((c) => [c.id, c]));
const files = manifest.edit.order.map((id) => {
  if (!byId[id]) throw new Error(`unknown clip id "${id}"`);
  const f = join(dir, byId[id].file);
  if (!existsSync(f)) throw new Error(`missing clip file ${f}`);
  return f;
});

// Seamless loop: main chain starts at clip 1 @ SKIP+XF; a final 0.5 s tail (clip 1 @ SKIP..SKIP+XF)
// dissolves in last, so the last frame is the frame just before the first one.
const inputs = [...files, files[0]];
const segs = inputs.map((_, i) => {
  const isTail = i === inputs.length - 1;
  const start = i === 0 ? SKIP + XF : SKIP;
  const dur = i === 0 ? LEN - XF : isTail ? XF : LEN;
  return { start, dur };
});

const parts = segs.map(
  (s, i) => `[${i}:v]trim=start=${s.start}:duration=${s.dur},setpts=PTS-STARTPTS,scale=1920:1080:flags=lanczos,setsar=1,fps=${FPS},format=yuv420p[v${i}]`,
);
let acc = segs[0].dur;
let last = 'v0';
for (let i = 1; i < segs.length; i++) {
  const out = `x${i}`;
  parts.push(`[${last}][v${i}]xfade=transition=fade:duration=${XF}:offset=${(acc - XF).toFixed(3)}[${out}]`);
  acc += segs[i].dur - XF;
  last = out;
}
const totalSeconds = +acc.toFixed(2);
// Warm grade toward tiger #f15d3d / gold #cba052 (subtle), light temporal grain.
parts.push(
  `[${last}]colorbalance=rs=0.03:gs=0.005:bs=-0.04:rm=0.04:gm=0.01:bm=-0.05:rh=0.03:bh=-0.03,eq=saturation=1.06:contrast=1.03,noise=alls=5:allf=t[g]`,
);

const tmp = mkdtempSync(join(tmpdir(), 'hero-'));
const master = join(tmp, 'master.mkv');
const run = (args) => execFileSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });
const MB = 1024 * 1024;

try {
  run([...inputs.flatMap((f) => ['-i', f]), '-filter_complex', parts.join(';'), '-map', '[g]', '-an', '-c:v', 'libx264', '-crf', '8', '-preset', 'veryfast', master]);

  const jobs = [
    { out: 'public/video/hero-1080.mp4', max: 4, crfs: [24, 26, 28, 30, 32], args: (crf) => ['-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', crf, '-pix_fmt', 'yuv420p', '-movflags', '+faststart'] },
    { out: 'public/video/hero-720.mp4', max: 2, crfs: [24, 26, 28, 30, 32], args: (crf) => ['-vf', 'scale=1280:720:flags=lanczos', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', crf, '-pix_fmt', 'yuv420p', '-movflags', '+faststart'] },
    { out: 'public/video/hero.webm', max: 4, crfs: [34, 36, 38, 40, 44], args: (crf) => ['-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', crf, '-row-mt', '1', '-pix_fmt', 'yuv420p'] },
  ];
  const report = [];
  for (const j of jobs) {
    const dest = join(root, j.out);
    let size = Infinity;
    for (const crf of j.crfs) {
      run(['-i', master, '-an', ...j.args(String(crf)), dest]);
      size = statSync(dest).size;
      if (size <= j.max * MB) { report.push(`${j.out} crf ${crf} ${(size / MB).toFixed(2)} MB`); break; }
    }
    if (size > j.max * MB) throw new Error(`${j.out} is ${(size / MB).toFixed(2)} MB, over the ${j.max} MB limit even at the highest CRF`);
  }
  run(['-i', master, '-frames:v', '1', '-vf', 'scale=1920:-2', '-q:v', '4', join(root, 'src/assets/images/home3d/hero-poster.jpg')]);

  manifest.edit.totalSeconds = totalSeconds;
  writeFileSync(manifestUrl, JSON.stringify(manifest, null, 2) + '\n');
  console.log(`hero video: ${totalSeconds}s\n  ${report.join('\n  ')}`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
