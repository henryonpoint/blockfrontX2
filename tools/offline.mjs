// Embed the pinned Three.js modules for a double-clickable, offline single-player build.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import '../build.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const data = js => 'data:text/javascript;base64,' + Buffer.from(js).toString('base64');
const core = read('node_modules/three/build/three.core.min.js');
const three = read('node_modules/three/build/three.module.min.js').replaceAll('./three.core.min.js', 'three-core');
const imports = { 'three-core': data(core), three: data(three) };
const html = read('index.html').replace(/<script type="importmap">.*?<\/script>/, () =>
  '<!-- Three.js\n' + read('node_modules/three/LICENSE') + '\n-->\n<script type="importmap">' + JSON.stringify({ imports }) + '</script>');
if (!html.includes(imports.three)) throw new Error('Three.js import map was not found');
fs.mkdirSync(path.join(root, 'out'), { recursive: true });
fs.writeFileSync(path.join(root, 'out/Blockfront-X2.html'), html);
console.log('Built out/Blockfront-X2.html');
