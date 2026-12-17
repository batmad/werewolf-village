import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Docker ships the built React bundle from a separate frontend stage',()=>{
 const docker=read('Dockerfile');assert.match(docker,/AS frontend/);assert.match(docker,/RUN npm run build:types && npm run build:react/);assert.match(docker,/COPY --from=frontend.*\/build\/public\/ .\/public\//);assert.match(read('deploy/build-react.mjs'),/public\/react-roster\.bundle\.js/);
});
test('hosted browser acceptance requires actual React roster and complete player count',()=>{
 for(const name of ['ci','acceptance']){const yaml=read('.github/workflows/'+name+'.yml');assert.match(yaml,/npm run build(?:\s|$)/);assert.match(yaml,/browser-acceptance\.py.*--require-react/);}
 const pkg=JSON.parse(read('package.json'));assert.match(pkg.scripts.build,/npm run build:react/);
 const browser=read('deploy/browser-acceptance.py');assert.match(browser,/to_have_attribute\('data-renderer','react'/);assert.match(browser,/to_have_count\(a.players/);
});
