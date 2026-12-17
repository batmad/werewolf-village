import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
export function validateLock(manifest, raw) {
const lock = JSON.parse(raw);
const fail = message => { throw new Error(`Dependency lock: ${message}`); };
if (lock.lockfileVersion !== 3 || !lock.packages?.['']) fail('expected npm v3 lockfile');
const root = lock.packages[''];
if (root.name !== manifest.name || root.version !== manifest.version || lock.version !== manifest.version || lock.name !== manifest.name) fail('release identity mismatch');
for (const section of ['dependencies', 'devDependencies']) {
  const expected = manifest[section] ?? {};
  const actual = root[section] ?? {};
  if (Object.keys(expected).length !== Object.keys(actual).length) fail(`${section} mismatch`);
  for (const [name, version] of Object.entries(expected)) {
    if (actual[name] !== version || lock.packages[`node_modules/${name}`]?.version !== version) fail(`unlocked direct dependency ${name}`);
  }
}
for (const [name, entry] of Object.entries(lock.packages)) {
  if (!name) continue;
  if (entry.link || !entry.version || !entry.resolved?.startsWith('https://registry.npmjs.org/') || !/^sha(256|384|512)-[A-Za-z0-9+/]+={0,2}$/.test(entry.integrity ?? '')) fail(`missing registry provenance or integrity: ${name}`);
}
return {version: manifest.version, packages: Object.keys(lock.packages).length - 1, sha256: createHash('sha256').update(raw).digest('hex')};
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(validateLock(JSON.parse(readFileSync('package.json','utf8')),readFileSync('package-lock.json'))));
}
