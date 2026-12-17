import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root));
const manifest = JSON.parse(read('deploy/frozen-build.json'));
const pkg = JSON.parse(read('package.json'));
if (manifest.release !== pkg.version) throw Error('Frozen release identity mismatch');
const entries = Object.entries(manifest.files);
if (!manifest.files['public/react-roster.bundle.js'] || !entries.length) throw Error('Missing frozen bundle evidence');
for (const [name, expected] of entries) {
  if (!/^(?:react\/|src\/|public\/|deploy\/build-react\.mjs$|package(?:-lock)?\.json$|tsconfig\.json$)/.test(name) || name.split('/').includes('..') || !/^[a-f0-9]{64}$/.test(expected)) throw Error('Invalid manifest entry: '+name);
  const actual = createHash('sha256').update(read(name)).digest('hex');
  if (actual !== expected) throw Error('Frozen artifact mismatch: '+name);
}
console.log(JSON.stringify({release:manifest.release,files:entries.length,status:'matched',notice:'Byte consistency only; not runtime acceptance or independent build provenance.'}));
