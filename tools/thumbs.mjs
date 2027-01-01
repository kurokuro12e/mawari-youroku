// 普請と家具の札にのせる絵を、3Dの部品から撮る。node tools/thumbs.mjs [python] → public/faces/tw-名前.webp など
import { createServer } from 'vite'; import { createRequire } from 'node:module'; import { writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process';
const { chromium } = createRequire(import.meta.url)('playwright'), port = 5800 + (process.pid % 150), srv = await createServer({ server: { port, hmr: false }, logLevel: 'error' }); await srv.listen();
const LIST = { 'tw-street': [['tw_pave', 0, 0], ['tw_pave', 0, -2.95], ['tw_pave', 0, 2.95], ['tw_lamp', -2.3, -1], ['tw_lamp', 2.3, -1]], 'tw-house': [['tw_house']], 'tw-bath': [['tw_bath']], 'tw-field': [['tw_field'], ['tw_crop']], 'tw-market': [['tw_market']], 'tw-cat': [['tw_cat']], 'tw-yagura': [['tw_yagura']],
  ...Object.fromEntries(['sofa', 'horn', 'plush', 'scope', 'clock', 'rack', 'gold'].map((k) => [`mk-${k}`, [[`mk_${k}`]]])), 'mk-tank': [['mk_tank'], ['mk_fish']], ...Object.fromEntries(['inn', 'hall', 'fumi', 'cook', 'smith'].map((k) => [`room-${k}`, [[`room_${k}`], ['bed', -3.3, -2.05], ['mk_sofa', 0.6, -2.4]]])) };
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await br.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message)); await p.goto(`http://localhost:${port}/viewer.html?m=models/hero.glb`);
const out = await p.evaluate(async (LIST) => {
  const at = async (f) => import(/* @vite-ignore */ f), src = await (await fetch('/src/viewer.js')).text(), id = (k) => src.match(new RegExp(`from "([^"]*${k}[^"]*)"`))[1];
  const T = await at(id('three\\.js')), { GLTFLoader } = await at(id('GLTFLoader')), { addOutline, outlineUniforms, toonLights, toonMaterial } = await at('/src/toon.js'), W = 416, parts = {};
  for (const f of ['town', 'home']) (await new GLTFLoader().loadAsync(`models/${f}.glb`)).scene.traverse((m) => { if (m.isMesh) parts[m.name] = m.geometry; });
  const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, W); r.shadowMap.enabled = true; outlineUniforms.uRes.value.set(W, W); outlineUniforms.uInk.value = 0.72; const o = {};
  for (const [name, list] of Object.entries(LIST)) {
    const s = new T.Scene(), room = name.startsWith('room'), out = name.startsWith('tw'); s.background = new T.Color(out ? 0xa9dff5 : room ? 0x3a2c56 : 0xffe2b0); const { key } = toonLights(s, 2048), g = new T.Group(); s.add(g);
    for (const [k, x = 0, z = 0] of list) { const m = new T.Mesh(parts[k], toonMaterial({ vertexColors: true })), c = parts[k].attributes.color; m.position.set(x, 0, z); m.castShadow = m.receiveShadow = true; addOutline(m, 2.4, (i) => c.getW(i)); g.add(m); }
    const b = new T.Box3().setFromObject(g), c = b.getCenter(new T.Vector3()), R = b.getSize(new T.Vector3()).length() / 2; key.position.set(-3, 6, 5); Object.assign(key.shadow.camera, { left: -R * 1.5, right: R * 1.5, top: R * 1.5, bottom: -R * 1.5, near: 0.1, far: 40 }); key.shadow.camera.updateProjectionMatrix();
    if (!room) { const f = new T.Mesh(new T.CircleGeometry(200, 40).rotateX(-Math.PI / 2), toonMaterial({ color: out ? 0x8fd06a : 0xe0a566 })); f.position.y = -0.01; f.receiveShadow = true; s.add(f); }
    const cam = new T.PerspectiveCamera(24, 1, 0.1, 200), d = R / Math.sin(12 * Math.PI / 180) * (room ? 0.66 : 0.9); cam.position.set(c.x + d * (room ? 0 : 0.34), c.y + d * (room ? 0.5 : 0.3), c.z + d * 0.85); cam.lookAt(c); r.render(s, cam); o[name] = r.domElement.toDataURL('image/png');
  }
  return o;
}, LIST);
for (const [k, v] of Object.entries(out)) writeFileSync(`public/faces/${k}.png`, Buffer.from(v.split(',')[1], 'base64')); await br.close(); await srv.close();
execFileSync(process.argv[2] || 'python3', ['-I', '-c', "import glob,os\nfrom PIL import Image\nL=sorted(f for q in ('tw','mk','room') for f in glob.glob(f'public/faces/{q}-*.png'))\nfor i,f in enumerate(L):\n    m=Image.open(f).convert('RGB').resize((208,208),3); m.save(f[:-3]+'webp',quality=82,method=6); os.remove(f)"]); console.log(Object.keys(out).length, '枚'); process.exit(0);
