import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { setTimeout as pause } from 'node:timers/promises';
import { randomUUID } from 'node:crypto';

const project = 'bayflow-test-' + randomUUID();
function compose(...args) {
  return execFileSync('docker', ['compose', '-p', project, '-f', 'compose.yaml',
    '-f', 'compose.test.yaml', ...args], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit']}).trim();
}

try {
  compose('up', '--build', '-d');
  const address = compose('port', 'app', '8080');
  const url = 'http://' + address + '/api/jobs';
  const post = path => fetch(url + path, {method: 'POST'});
  async function submit(label) {
    const response = await fetch(url, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({label, material: 'PLA'})
    });
    assert.equal(response.status, 201);
    return (await response.json()).id;
  }

  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    const response = await fetch(url, {signal: AbortSignal.timeout(2000)}).catch(() => null);
    if (response?.ok) {
      ready = true;
      break;
    }
    await pause(1000);
  }
  assert.ok(ready, 'BayFlow failed to start');
  const first = await submit('Camera mount');
  const second = await submit('Dial');
  const start = (id, printer) => post('/' + id + '/start?printerId=' + printer);
  const finish = id => post('/' + id + '/finish');
  assert.equal((await finish(first)).status, 409);
  assert.equal((await start(first, 3)).status, 400);

  const claims = await Promise.all([start(first, 1), start(second, 1)]);
  assert.deepEqual(claims.map(r => r.status).sort(), [200, 409]);
  const jobs = await (await fetch(url)).json();
  assert.deepEqual(jobs.map(job => job.id), [first, second]);
  const running = jobs.find(job => job.status === 'RUNNING');
  const waiting = jobs.find(job => job.status === 'WAITING');
  assert.equal(running.printerId, 1);
  assert.equal(waiting.printerId, null);
  assert.equal((await start(running.id, 2)).status, 409);
  assert.equal((await finish(running.id)).status, 200);
  assert.equal((await finish(running.id)).status, 409);
  assert.equal((await start(waiting.id, 1)).status, 200);

  const third = await submit('Bracket');
  assert.equal((await start(third, 2)).status, 200);
  const final = await (await fetch(url)).json();
  assert.equal(final.find(job => job.id === running.id).status, 'DONE');
  assert.deepEqual(final.filter(job => job.status === 'RUNNING').map(job => job.printerId), [1, 2]);
  console.log('Passed: conflicting claims, job transitions, printer reuse and parallel prints.');
} catch (error) {
  compose('logs', '--tail', '30', 'app');
  throw error;
} finally {
  // Only the randomly named test project owns this temporary volume.
  compose('down', '--volumes');
}
