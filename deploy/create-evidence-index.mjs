import {createHash} from 'node:crypto';
import {readdir, readFile, lstat, mkdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

function arg(name) {
  const prefix = `--${name}=`;
  const item = process.argv.find(value => value.startsWith(prefix));
  return item ? item.slice(prefix.length) : undefined;
}
function listArg(name) {
  const value = arg(name);
  return value ? value.split(',').map(item => item.trim()).filter(Boolean) : [];
}
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

async function walk(root, current = root, files = []) {
  for (const entry of await readdir(current, {withFileTypes: true})) {
    const full = path.join(current, entry.name);
    const info = await lstat(full);
    if (info.isSymbolicLink()) throw new Error(`Symlink is not allowed in evidence bundle: ${path.relative(root, full)}`);
    if (info.isDirectory()) await walk(root, full, files);
    else if (info.isFile()) files.push(full);
    else throw new Error(`Unsupported evidence entry: ${path.relative(root, full)}`);
  }
  return files;
}

export async function createEvidenceIndex({root, out, env = process.env, now = new Date(), requireContext = false, requiredArtifacts = [], upstreamStatusFile} = {}) {
  if (!root || !out) throw new Error('Both evidence root and output path are required');
  const absoluteRoot = path.resolve(root);
  const absoluteOut = path.resolve(out);
  const pkg = JSON.parse(await readFile('package.json', 'utf8'));
  const commit = env.GITHUB_SHA || null;
  if (commit && !/^[a-f0-9]{40}$/i.test(commit)) throw new Error('GITHUB_SHA must be a 40-character commit SHA');
  if (requireContext && (!commit || !env.GITHUB_REPOSITORY || !env.GITHUB_RUN_ID || !env.GITHUB_WORKFLOW || !env.GITHUB_REF)) {
    throw new Error('Incomplete GitHub Actions provenance context');
  }
  if (upstreamStatusFile) {
    const upstream = JSON.parse(await readFile(path.resolve(upstreamStatusFile), 'utf8'));
    for (const name of ['acceptance', 'endurance']) {
      if (upstream[name] !== 'success') throw new Error(`Upstream ${name} job did not succeed`);
    }
  }
  for (const artifact of requiredArtifacts) {
    if (!artifact || artifact.includes('..') || path.isAbsolute(artifact)) throw new Error(`Invalid required artifact name: ${artifact}`);
    const artifactPath = path.join(absoluteRoot, artifact);
    const info = await lstat(artifactPath).catch(() => null);
    if (!info?.isDirectory()) throw new Error(`Required evidence artifact is missing: ${artifact}`);
    const artifactFiles = await walk(artifactPath);
    if (artifactFiles.length === 0) throw new Error(`Required evidence artifact is empty: ${artifact}`);
  }
  const files = [];
  for (const file of await walk(absoluteRoot)) {
    if (file === absoluteOut) continue;
    const bytes = await readFile(file);
    files.push({path: path.relative(absoluteRoot, file).split(path.sep).join('/'), bytes: bytes.length, sha256: sha256(bytes)});
  }
  if (files.length === 0) throw new Error('No acceptance evidence files were collected');
  files.sort((a, b) => a.path.localeCompare(b.path));
  const evidence = {
    schemaVersion: 1,
    releaseVersion: pkg.version,
    sourceCommit: commit,
    repository: env.GITHUB_REPOSITORY || null,
    workflow: env.GITHUB_WORKFLOW || null,
    runId: env.GITHUB_RUN_ID || null,
    runAttempt: env.GITHUB_RUN_ATTEMPT || null,
    ref: env.GITHUB_REF || null,
    event: env.GITHUB_EVENT_NAME || null,
    generatedAt: now.toISOString(),
    packageLockSha256: sha256(await readFile('package-lock.json')),
    frozenManifestSha256: sha256(await readFile('deploy/frozen-build.json')),
    evidenceFileCount: files.length,
    files,
    limitations: [
      'The index proves the bytes collected by this workflow run, not the truth of test outcomes by itself.',
      'Review hosted workflow conclusions and the original GitHub run alongside this index.',
      'This index does not independently prove source authorship or production deployment.'
    ]
  };
  await mkdir(path.dirname(absoluteOut), {recursive: true});
  await writeFile(absoluteOut, JSON.stringify(evidence, null, 2) + '\n');
  return evidence;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await createEvidenceIndex({
      root: arg('root'),
      out: arg('out'),
      requireContext: process.argv.includes('--require-github-context'),
      requiredArtifacts: listArg('require-artifacts'),
      upstreamStatusFile: arg('upstream-status')
    });
    console.log(JSON.stringify({
      releaseVersion: result.releaseVersion,
      sourceCommit: result.sourceCommit,
      evidenceFileCount: result.evidenceFileCount,
      packageLockSha256: result.packageLockSha256,
      frozenManifestSha256: result.frozenManifestSha256,
      output: path.resolve(arg('out'))
    }));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
