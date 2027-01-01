// glb の部品を1つずつ並べて撮る。node tools/parts.mjs 出力.png ファイル.glb [列数] [部品,部品…]
import { createServer } from 'vite'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'), [out, file, cols = 4, only = ''] = process.argv.slice(2), port = 5600 + (process.pid % 200);
const srv = await createServer({ server: { port, hmr: false }, logLevel: 'error' }); await srv.listen();
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await br.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message)); await p.goto(`http://localhost:${port}/viewer.html?m=models/hero.glb`);
const n = await p.evaluate(async ({ file, cols, only, W }) => {
  const at = async (f) => import(/* @vite-ignore */ f), src = await (await fetch('/src/viewer.js')).text(), id = (k) => src.match(new RegExp(`from "([^"]*${k}[^"]*)"`))[1];
  const T = await at(id('three\\.js')), { GLTFLoader } = await at(id('GLTFLoader')), { addOutline, outlineUniforms, toonLights, toonMaterial } = await at('/src/toon.js');
  const g = await new GLTFLoader().loadAsync(file), list = []; g.scene.traverse((m) => m.isMesh && (!only || only.split(',').includes(m.name)) && list.push(m)); const rows = Math.ceil(list.length / cols);
  const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(cols * W, rows * W); r.shadowMap.enabled = true; r.setScissorTest(true); document.body.replaceChildren(r.domElement); document.body.style.margin = 0; outlineUniforms.uRes.value.set(W, W); outlineUniforms.uInk.value = 0.72;
  list.forEach((m, i) => {
    const s = new T.Scene(); s.background = new T.Color(0xbfe0b0); const { key } = toonLights(s, 1024), b = new T.Box3().setFromBufferAttribute(m.geometry.attributes.position), c = b.getCenter(new T.Vector3()), R = b.getSize(new T.Vector3()).length() / 2; key.position.set(-3, 6, 5); Object.assign(key.shadow.camera, { left: -R * 1.4, right: R * 1.4, top: R * 1.4, bottom: -R * 1.4, near: 0.1, far: 30 }); key.shadow.camera.updateProjectionMatrix();
    const o = new T.Mesh(m.geometry, toonMaterial({ vertexColors: true })), q = m.geometry.attributes.color; o.castShadow = o.receiveShadow = true; addOutline(o, 2, (k) => q.getW(k)); s.add(o); const f = new T.Mesh(new T.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), toonMaterial({ color: 0x9ccc86 })); f.position.y = -0.005; f.receiveShadow = true; s.add(f);
    const cam = new T.PerspectiveCamera(24, 1, 0.1, 200), d = R / Math.sin(12 * Math.PI / 180) * 0.98; cam.position.set(c.x + d * 0.34, c.y + d * 0.42, c.z + d * 0.84); cam.lookAt(c); const x = (i % cols) * W, y = (rows - 1 - Math.floor(i / cols)) * W; r.setViewport(x, y, W, W); r.setScissor(x, y, W, W); r.render(s, cam);
  });
  return [cols * W, rows * W, list.map((m) => m.name).join(' ')];
}, { file, cols: +cols, only, W: 420 });
await p.setViewportSize({ width: n[0], height: n[1] }); await p.screenshot({ path: out }); console.log(n[2]); await br.close(); await srv.close(); process.exit(0);
