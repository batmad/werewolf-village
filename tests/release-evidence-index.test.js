import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, writeFile, readFile, rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createEvidenceIndex} from '../deploy/create-evidence-index.mjs';

test('release evidence index records commit context and sorted SHA-256 inventory', async () => {
  const temp = await mkdtemp(path.join(os.tmpdir(), 'werewolf-evidence-'));
  const root = path.join(temp, 'collected');
  const out = path.join(temp, 'index.json');
  await mkdir(path.join(root, 'browser'), {recursive: true});
  await writeFile(path.join(root, 'browser', 'result.log'), 'PASS\n');
  await writeFile(path.join(root, 'summary.json'), '{"passed":true}\n');
  const env = {
    GITHUB_SHA: 'a'.repeat(40), GITHUB_REPOSITORY: 'example/werewolf-village',
    GITHUB_RUN_ID: '12345', GITHUB_RUN_ATTEMPT: '2',
    GITHUB_WORKFLOW: 'Consolidated release candidate', GITHUB_REF: 'refs/heads/main',
    GITHUB_EVENT_NAME: 'workflow_dispatch'
  };
  try {
    const result = await createEvidenceIndex({root, out, env, now: new Date('2026-12-17T00:00:00.000Z'), requireContext: true});
    assert.equal(result.releaseVersion, JSON.parse(await readFile('package.json', 'utf8')).version);
    assert.equal(result.sourceCommit, 'a'.repeat(40));
    assert.equal(result.evidenceFileCount, 2);
    assert.deepEqual(result.files.map(file => file.path), ['browser/result.log', 'summary.json']);
    assert.match(result.files[0].sha256, /^[a-f0-9]{64}$/);
    assert.equal(JSON.parse(await readFile(out, 'utf8')).repository, env.GITHUB_REPOSITORY);
  } finally { await rm(temp, {recursive: true, force: true}); }
});

test('release evidence index rejects malformed commit identity', async () => {
  const temp = await mkdtemp(path.join(os.tmpdir(), 'werewolf-evidence-invalid-'));
  try {
    await assert.rejects(createEvidenceIndex({root: temp, out: path.join(temp, 'index.json'), env: {GITHUB_SHA: 'bad'}}), /GITHUB_SHA must be a 40-character commit SHA/);
  } finally { await rm(temp, {recursive: true, force: true}); }
});


test('release evidence index rejects empty collection and missing required artifact', async () => {
  const temp = await mkdtemp(path.join(os.tmpdir(), 'werewolf-evidence-empty-'));
  const root = path.join(temp, 'collected');
  await mkdir(root, {recursive: true});
  try {
    await assert.rejects(
      createEvidenceIndex({root, out:path.join(temp,'index.json'), env:{}, requiredArtifacts:['browser-evidence-5-players']}),
      /Required evidence artifact is missing/
    );
    await assert.rejects(
      createEvidenceIndex({root, out:path.join(temp,'index.json'), env:{}}),
      /No acceptance evidence files/
    );
  } finally { await rm(temp,{recursive:true,force:true}); }
});

test('release evidence index rejects incomplete upstream job outcomes', async () => {
  const temp = await mkdtemp(path.join(os.tmpdir(), 'werewolf-evidence-upstream-'));
  const root = path.join(temp,'collected');
  await mkdir(path.join(root,'browser-evidence-5-players'),{recursive:true});
  await writeFile(path.join(root,'browser-evidence-5-players','result.log'),'PASS\n');
  const status=path.join(temp,'upstream.json');
  await writeFile(status,JSON.stringify({acceptance:'success',endurance:'failure'}));
  try {
    await assert.rejects(
      createEvidenceIndex({root,out:path.join(temp,'index.json'),env:{},upstreamStatusFile:status}),
      /Upstream endurance job did not succeed/
    );
  } finally { await rm(temp,{recursive:true,force:true}); }
});

test('release evidence index requires every declared artifact to contain evidence', async () => {
  const temp = await mkdtemp(path.join(os.tmpdir(), 'werewolf-evidence-required-'));
  const root = path.join(temp,'collected');
  await mkdir(path.join(root,'browser-evidence-5-players'),{recursive:true});
  await mkdir(path.join(root,'endurance-evidence'),{recursive:true});
  await writeFile(path.join(root,'browser-evidence-5-players','result.log'),'PASS\n');
  await writeFile(path.join(root,'endurance-evidence','final.json'),'{}\n');
  const status=path.join(temp,'upstream.json');
  await writeFile(status,JSON.stringify({acceptance:'success',endurance:'success'}));
  const env={GITHUB_SHA:'b'.repeat(40),GITHUB_REPOSITORY:'example/werewolf',GITHUB_RUN_ID:'1',GITHUB_WORKFLOW:'Release',GITHUB_REF:'refs/heads/main'};
  try {
    const result=await createEvidenceIndex({
      root,out:path.join(temp,'index.json'),env,upstreamStatusFile:status,
      requiredArtifacts:['browser-evidence-5-players','endurance-evidence']
    });
    assert.equal(result.evidenceFileCount,2);
  } finally { await rm(temp,{recursive:true,force:true}); }
});
