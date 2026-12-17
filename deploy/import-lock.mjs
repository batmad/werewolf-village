// Import an artifact from the dependency-lock workflow, without installing packages.
import {readFileSync,writeFileSync,renameSync,rmSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {validateLock} from './verify-lock.mjs';
const dir = process.argv[2];
if (!dir) throw new Error('Usage: npm run lock:import -- <extracted-artifact-directory>');
const base = resolve(dir);
const manifest = readFileSync('package.json');
const lock = readFileSync(join(base,'package-lock.json'));
const commit = readFileSync(join(base,'lock-source-commit.txt'),'utf8').trim();
if (!/^[a-f0-9]{40}$/.test(commit)) throw new Error('Invalid source commit');
const checksums = readFileSync(join(base,'lock-checksums.txt'),'utf8').trim().split(/\r?\n/);
const hash = b => createHash('sha256').update(b).digest('hex');
for (const [name,bytes] of [['package.json',manifest],['package-lock.json',lock]]) {
  if (!checksums.includes(`${hash(bytes)}  ${name}`)) throw new Error(`Checksum mismatch: ${name}`);
}
const result = validateLock(JSON.parse(manifest),lock);
if (existsSync('package-lock.json')) throw new Error('Refusing to overwrite existing package-lock.json; review it first');
const tmp = `package-lock.json.${process.pid}.tmp`;
try { writeFileSync(tmp,lock,{flag:'wx'}); renameSync(tmp,'package-lock.json'); }
finally { rmSync(tmp,{force:true}); }
console.log(JSON.stringify({...result,sourceCommit:commit,notice:'Review artifact provenance and commit the lockfile before npm ci.'}));
