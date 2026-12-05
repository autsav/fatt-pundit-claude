// Edit + encode the AI-animated hero loop. Usage: node scripts/make-hero-video.mjs [clipsDir]
// clipsDir defaults to assets/hero-clips (the raw clips' archive). Every output is encoded into a temp dir first and
// copied into public/video + the poster only once every job has succeeded, so a failed run never leaves a mixed set.
// Order comes from src/data/hero-video.json. Needs ffmpeg (Homebrew path below or on PATH).
import { readFileSync, writeFileSync, mkdtempSync, rmSync, statSync, existsSync, copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const FFMPEG = existsSync('/opt/homebrew/bin/ffmpeg') ? '/opt/homebrew/bin/ffmpeg' : 'ffmpeg';
const root = fileURLToPath(new URL('..', import.meta.url));
const dir = process.argv[2] ?? join(root, 'assets/hero-clips');
const manifestUrl = new URL('../src/data/hero-video.json', import.meta.url);
const manifest = JSON.parse(readFileSync(manifestUrl, 'utf8'));

const SKIP = 0.2; // drop each clip's first frames (model warm-up)
const LEN = 2.6; // default kept per clip; a clip may set its own `hold` in the manifest
const DIP = 0.2; // the one soft moment: a short dip to black at the loop seam
const FPS = 30;

const byId = Object.fromEntries(manifest.clips.map((c) => [c.id, c]));
const shots = manifest.edit.order.map((id) => {
  const c = byId[id];
  if (!c) throw new Error(`unknown clip id "${id}"`);
  const f = join(dir, c.file);
  if (!existsSync(f)) throw new Error(`missing clip file ${f}`);
  return { f, dur: c.hold ?? LEN };
});

// Hard cuts between shots (a dissolve between two different dishes reads as a double exposure).
// The loop seam dips to black: the film fades out at its end and in at its start.
const parts = shots.map(
  (s, i) => `[${i}:v]trim=start=${SKIP}:duration=${s.dur},setpts=PTS-STARTPTS,scale=1920:1080:force_original_aspect_ratio=increase:flags=lanczos,crop=1920:1080,setsar=1,fps=${FPS},format=yuv420p[v${i}]`,
);
const totalSeconds = +shots.reduce((t, s) => t + s.dur, 0).toFixed(2);
parts.push(`${shots.map((_, i) => `[v${i}]`).join('')}concat=n=${shots.length}:v=1:a=0[cat]`);
// Warm cinematic grade toward tiger #f15d3d / gold #cba052, a soft vignette, light temporal grain, the seam dip.
parts.push(
  `[cat]colorbalance=rs=0.03:gs=0.005:bs=-0.04:rm=0.04:gm=0.01:bm=-0.05:rh=0.03:bh=-0.03,eq=saturation=1.08:contrast=1.05,vignette=PI/5,noise=alls=4:allf=t,fade=t=in:st=0:d=${DIP},fade=t=out:st=${(totalSeconds - DIP).toFixed(3)}:d=${DIP}[g]`,
);
const inputs = shots.map((s) => s.f);

const tmp = mkdtempSync(join(tmpdir(), 'hero-'));
const master = join(tmp, 'master.mkv');
const run = (args) => execFileSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });
const MB = 1024 * 1024;

try {
  run([...inputs.flatMap((f) => ['-i', f]), '-filter_complex', parts.join(';'), '-map', '[g]', '-an', '-c:v', 'libx264', '-crf', '8', '-preset', 'veryfast', master]);

  const jobs = [
    { out: 'public/video/hero-1080.mp4', max: 8, crfs: [24, 26, 28, 30, 32], args: (crf) => ['-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', crf, '-pix_fmt', 'yuv420p', '-movflags', '+faststart'] },
    { out: 'public/video/hero-720.mp4', max: 4, crfs: [24, 26, 28, 30, 32], args: (crf) => ['-vf', 'scale=1280:720:flags=lanczos', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', crf, '-pix_fmt', 'yuv420p', '-movflags', '+faststart'] },
    { out: 'public/video/hero.webm', max: 8, crfs: [34, 36, 38, 40, 44], args: (crf) => ['-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', crf, '-row-mt', '1', '-pix_fmt', 'yuv420p'] },
  ];
  const report = [];
  const done = []; // [temp file, final path]
  for (const j of jobs) {
    const dest = join(tmp, basename(j.out));
    done.push([dest, join(root, j.out)]);
    let size = Infinity;
    for (const crf of j.crfs) {
      run(['-i', master, '-an', ...j.args(String(crf)), dest]);
      size = statSync(dest).size;
      if (size <= j.max * MB) { report.push(`${j.out} crf ${crf} ${(size / MB).toFixed(2)} MB`); break; }
    }
    if (size > j.max * MB) throw new Error(`${j.out} is ${(size / MB).toFixed(2)} MB, over the ${j.max} MB limit even at the highest CRF`);
  }
  const poster = join(tmp, 'hero-poster.jpg');
  run(['-ss', '0.6', '-i', master, '-frames:v', '1', '-vf', 'scale=1920:-2', '-q:v', '4', poster]);
  done.push([poster, join(root, 'src/assets/images/home3d/hero-poster.jpg')]);

  // Every job succeeded: only now replace the published files.
  for (const [from, to] of done) copyFileSync(from, to);

  manifest.edit.totalSeconds = totalSeconds;
  writeFileSync(manifestUrl, JSON.stringify(manifest, null, 2) + '\n');
  console.log(`hero video: ${totalSeconds}s\n  ${report.join('\n  ')}`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
