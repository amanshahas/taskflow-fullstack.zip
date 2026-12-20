// End-to-end API check. Run with: npm test
process.env.DB_FILE = ':memory:';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
const assert = require('assert');
const app = require('./app');

(async () => {
  const server = app.listen(0);
  const base = `http://localhost:${server.address().port}/api`;
  const call = async (path, method = 'GET', body, token) => {
    const res = await fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: body && JSON.stringify(body),
    });
    return { status: res.status, data: res.status === 204 ? null : await res.json() };
  };
  const ok = (name) => console.log('PASS', name);

  let r = await call('/tasks');
  assert.equal(r.status, 401); ok('unauthenticated request rejected (401)');

  r = await call('/auth/signup', 'POST', { email: 'a@b.com', password: 'short' });
  assert.equal(r.status, 400); ok('weak password rejected (400)');

  r = await call('/auth/signup', 'POST', { email: 'a@b.com', password: 'password123' });
  assert.equal(r.status, 201); const token = r.data.token; ok('signup returns JWT (201)');

  r = await call('/auth/signup', 'POST', { email: 'a@b.com', password: 'password123' });
  assert.equal(r.status, 409); ok('duplicate email rejected (409)');

  r = await call('/auth/login', 'POST', { email: 'a@b.com', password: 'wrongpass1' });
  assert.equal(r.status, 401); ok('bad login rejected (401)');

  r = await call('/auth/login', 'POST', { email: 'a@b.com', password: 'password123' });
  assert.equal(r.status, 200); ok('login returns JWT (200)');

  r = await call('/tasks', 'POST', { title: '' }, token);
  assert.equal(r.status, 400); ok('empty title rejected (400)');

  r = await call('/tasks', 'POST', { title: 'Write report', description: 'APA 7', dueDate: '2026-12-31' }, token);
  assert.equal(r.status, 201); const id = r.data.id; ok('create task (201)');

  r = await call(`/tasks/${id}`, 'PATCH', { isCompleted: true }, token);
  assert.equal(r.data.isCompleted, true); ok('toggle completion (PATCH)');

  r = await call(`/tasks/${id}`, 'PUT', { title: 'Write final report', description: 'APA 7', dueDate: '2026-12-30' }, token);
  assert.equal(r.data.title, 'Write final report'); ok('edit task (PUT)');

  r = await call('/auth/signup', 'POST', { email: 'c@d.com', password: 'password123' });
  r = await call(`/tasks/${id}`, 'DELETE', null, r.data.token);
  assert.equal(r.status, 404); ok("other user cannot delete task (404)");

  r = await call(`/tasks/${id}`, 'DELETE', null, token);
  assert.equal(r.status, 204); ok('delete task (204)');

  r = await call('/tasks', 'GET', null, token);
  assert.equal(r.data.length, 0); ok('list empty after delete');
  server.close();
  console.log('\nAll checks passed.');
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
