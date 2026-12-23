/**
 * Converts white/studio-background Nano Banana JPEG illustrations into clean RGBA PNG sprites
 * with edge-seeded flood-fill + feathered anti-aliased edges using headless Chromium Canvas,
 * keeping all interior whites (eyes, fur, shirts, collars) 100% opaque.
 *
 * Usage: node scripts/extract-transparent-sprites.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
];

function findChrome() {
  for (const p of CHROME_CANDIDATES) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Google Chrome binary not found for canvas PNG extraction.');
}

const ARTIFACT_DIR =
  'C:\\Users\\Asus\\.gemini\\antigravity\\brain\\6b058584-e974-4519-9c8a-bc4b8538b0f8';

const JOBS = [
  {
    src: path.join(ARTIFACT_DIR, 'cozy_puppy_mascot_1798044431367.jpg'),
    dest: 'public/assets/pets/puppy-sitting.png',
    maxWidth: 720,
    trim: true,
    whiteThreshold: 238,
  },
  {
    src: path.join(ARTIFACT_DIR, 'cream_lop_bunny_1798044435159.jpg'),
    dest: 'public/assets/pets/bunny-sitting.png',
    maxWidth: 720,
    trim: true,
    whiteThreshold: 238,
  },
  {
    src: path.join(ARTIFACT_DIR, 'dwarf_hamster_mascot_1798044496266.jpg'),
    dest: 'public/assets/pets/hamster-sitting.png',
    maxWidth: 720,
    trim: true,
    whiteThreshold: 238,
  },
  {
    src: path.join(ARTIFACT_DIR, 'monstera_pothos_plant_prop_1798044430862.jpg'),
    dest: 'public/assets/decor/indoor-plant.png',
    maxWidth: 780,
    trim: true,
    whiteThreshold: 238,
    clearClosedHoles: true,
  },
  {
    src: path.join(ARTIFACT_DIR, 'brass_lavender_telescope_prop_1798044435982.jpg'),
    dest: 'public/assets/decor/telescope.png',
    maxWidth: 820,
    trim: true,
    whiteThreshold: 238,
    clearClosedHoles: true,
  },
  {
    src: path.join(ARTIFACT_DIR, 'anime_girl_avatar_1798044435574.jpg'),
    dest: 'public/assets/characters/mira/standing-coral-cardigan.png',
    maxWidth: 960,
    trim: true,
    whiteThreshold: 238,
  },
];

// Dynamically append gaming chair & seated coral cardigan if passed or present via env/args
const extraArgs = process.argv.slice(2);
for (const entry of extraArgs) {
  const [srcPath, destRel] = entry.split('=');
  if (srcPath && destRel && fs.existsSync(srcPath)) {
    JOBS.push({
      src: srcPath,
      dest: destRel,
      maxWidth: 960,
      trim: true,
      whiteThreshold: 238,
    });
  }
}

async function processWithChrome(chromePath, job) {
  if (!fs.existsSync(job.src)) {
    console.warn(`Skipping missing source: ${job.src}`);
    return;
  }

  const ext = path.extname(job.src).toLowerCase() === '.png' ? 'image/png' : 'image/jpeg';
  const b64 = fs.readFileSync(job.src).toString('base64');
  const dataUri = `data:${ext};base64,${b64}`;

  const html = `<!doctype html>
<html>
<head><meta charset="utf-8" /></head>
<body style="margin:0;background:transparent;">
<pre id="out">PENDING</pre>
<script>
(async () => {
  try {
    const img = new Image();
    img.src = ${JSON.stringify(dataUri)};
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });

    const scale = Math.min(1, ${job.maxWidth} / img.naturalWidth);
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);

    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0, tail = 0;

    const thresh = ${job.whiteThreshold};
    function isBgCandidate(idx) {
      const p = idx * 4;
      const r = d[p], g = d[p + 1], b = d[p + 2];
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      return minC >= thresh && (maxC - minC) <= 24;
    }

    function push(idx) {
      if (idx < 0 || idx >= w * h || visited[idx]) return;
      if (!isBgCandidate(idx)) return;
      visited[idx] = 1;
      queue[tail++] = idx;
    }

    for (let x = 0; x < w; x++) {
      push(x);
      push((h - 1) * w + x);
    }
    for (let y = 0; y < h; y++) {
      push(y * w);
      push(y * w + (w - 1));
    }

    while (head < tail) {
      const cur = queue[head++];
      const x = cur % w;
      const y = (cur - x) / w;
      if (x > 0) push(cur - 1);
      if (x < w - 1) push(cur + 1);
      if (y > 0) push(cur - w);
      if (y < h - 1) push(cur + w);
    }

    // Clear visited background pixels (and strictly pure-white interior gaps on open-framed props)
    const clearClosed = ${job.clearClosedHoles ? 'true' : 'false'};
    for (let i = 0; i < w * h; i++) {
      const p = i * 4;
      if (visited[i]) {
        d[p + 3] = 0;
      } else if (
        clearClosed &&
        d[p] >= 250 &&
        d[p + 1] >= 250 &&
        d[p + 2] >= 250
      ) {
        visited[i] = 1;
        d[p + 3] = 0;
      }
    }

    // 1px soft feather for edge pixels adjacent to background
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        if (visited[idx]) continue;
        const p = idx * 4;
        const luma = (d[p] + d[p + 1] + d[p + 2]) / 3;
        const adjTransparent =
          visited[idx - 1] || visited[idx + 1] || visited[idx - w] || visited[idx + w];
        if (adjTransparent && luma > 218) {
          const factor = Math.max(0, Math.min(1, (250 - luma) / 32));
          d[p + 3] = Math.round(d[p + 3] * factor);
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);

    // Optional tight crop around non-transparent pixels with padding
    let minX = w, minY = h, maxX = -1, maxY = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (d[(y * w + x) * 4 + 3] > 8) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }

    let finalCanvas = canvas;
    if (${job.trim ? 'true' : 'false'} && maxX >= minX && maxY >= minY) {
      const pad = 12;
      const sx = Math.max(0, minX - pad);
      const sy = Math.max(0, minY - pad);
      const sw = Math.min(w - sx, maxX - minX + 1 + pad * 2);
      const sh = Math.min(h - sy, maxY - minY + 1 + pad * 2);
      finalCanvas = document.createElement('canvas');
      finalCanvas.width = sw;
      finalCanvas.height = sh;
      finalCanvas.getContext('2d').drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
    }

    const pngDataUrl = finalCanvas.toDataURL('image/png');
    document.getElementById('out').textContent = JSON.stringify({
      width: finalCanvas.width,
      height: finalCanvas.height,
      dataUrl: pngDataUrl,
    });
  } catch (err) {
    document.getElementById('out').textContent = 'ERR:' + String(err);
  }
})();
</script>
</body>
</html>`;

  const tmpHtml = path.join(
    process.cwd(),
    'node_modules',
    '.sprite-extract-' + Math.random().toString(36).slice(2, 7) + '.html'
  );
  fs.writeFileSync(tmpHtml, html, 'utf8');

  try {
    const fileUrl = 'file:///' + tmpHtml.replace(/\\/g, '/');
    const { stdout } = await execFileAsync(
      chromePath,
      [
        '--headless=new',
        '--disable-gpu',
        '--no-sandbox',
        '--virtual-time-budget=3000',
        '--dump-dom',
        fileUrl,
      ],
      { maxBuffer: 60 * 1024 * 1024 }
    );

    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    if (!match || match[1].startsWith('ERR:') || match[1] === 'PENDING') {
      throw new Error(`Extraction failed for ${job.dest}: ${match?.[1] ?? 'no output'}`);
    }

    const parsed = JSON.parse(match[1]);
    const base64 = parsed.dataUrl.replace(/^data:image\/png;base64,/, '');
    const destAbs = path.join(process.cwd(), job.dest);
    fs.mkdirSync(path.dirname(destAbs), { recursive: true });
    fs.writeFileSync(destAbs, Buffer.from(base64, 'base64'));
    console.log(`Extracted ${job.dest} (${parsed.width}x${parsed.height})`);
  } finally {
    fs.rmSync(tmpHtml, { force: true });
  }
}

async function main() {
  const chromePath = findChrome();
  for (const job of JOBS) {
    await processWithChrome(chromePath, job);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
