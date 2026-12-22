// Draws the picture behind the corner minimap and the full-screen map: the park
// model itself, seen from straight above by day, with no crowd or labels.
// Run it again after moving or rebuilding buildings, and commit the result.
//
//   npm run map        # builds, then rewrites src/map/aerial.webp
//
// The area drawn must match MAP in src/mapview.ts, which is read from there.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

/** Pixels per foot in the saved picture. */
const SCALE = 1.5;

const repo = path.resolve(__dirname, '..');
const root = path.join(repo, 'dist');
const out = path.join(repo, 'src/map/aerial.webp');
const m = /MAP = \{ x0: (-?\d+), x1: (-?\d+), z0: (-?\d+), z1: (-?\d+) \}/.exec(fs.readFileSync(path.join(repo, 'src/mapview.ts'), 'utf8'));
if (!m) throw new Error('MAP not found in src/mapview.ts');
const [x0, x1, z0, z1] = m.slice(1).map(Number);

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!p.startsWith(root) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

(async () => {
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 320, height: 200 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('PAGEERROR ' + e.message));
  await page.goto(`http://localhost:${server.address().port}/index.html?static&labels=off&quality=high`);
  await page.waitForFunction(() => window.dreamland && window.__look, null, { timeout: 180000 });
  const url = await page.evaluate(async ({ x0, x1, z0, z1, SCALE }) => {
    const { renderer, THREE } = window.__look;
    const d = window.dreamland;
    await d.settle();
    d.view(0, 0, 470, 0, 0, 'day');
    const { world } = d;
    let scene = world.root;
    while (scene.parent) scene = scene.parent;
    // Only the park: no people, flags or sky (which sit beside world.root), and no haze.
    scene.fog = null;
    for (const o of scene.children) if (o !== world.root && !o.isLight && !o.getObjectByProperty('isLight', true)) o.visible = false;
    world.root.traverse((o) => {
      if (o.isSprite) o.visible = false;
      if (o.isLOD) { o.autoUpdate = false; o.levels.forEach((l, i) => { l.object.visible = i === 0; }); }
    });
    const cam = new THREE.OrthographicCamera(x0, x1, -z0, -z1, 1, 1200);
    cam.position.set(0, 1000, 0);
    cam.up.set(0, 0, -1);
    cam.lookAt(0, 0, 0);
    cam.updateMatrixWorld();
    renderer.setRenderTarget(null);
    renderer.setPixelRatio(1);
    // Twice the size, scaled down after, for clean edges.
    const W = Math.round((x1 - x0) * SCALE), H = Math.round((z1 - z0) * SCALE);
    renderer.setSize(W * 2, H * 2);
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, cam);
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(renderer.domElement, 0, 0, W, H);
    return c.toDataURL('image/webp', 0.82);
  }, { x0, x1, z0, z1, SCALE });
  await browser.close();
  server.close();
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
  console.log(`${path.relative(repo, out)}: ${Math.round(fs.statSync(out).size / 1024)} KB`);
})().catch((e) => { console.error(e); process.exit(2); });
