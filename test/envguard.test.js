'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { parseEnv } = require('../src/parse');
const { checkEnv } = require('../src/check');

test('parses comments, export, quotes and inline comments', () => {
  const { values, invalid } = parseEnv(
    [
      '# comment',
      '',
      'A=1',
      'export B=two',
      'C="hello # not a comment"',
      "D='single'",
      'E=value # trailing',
      'F=',
    ].join('\n')
  );
  assert.deepStrictEqual(Object.fromEntries(values), {
    A: '1', B: 'two', C: 'hello # not a comment', D: 'single', E: 'value', F: '',
  });
  assert.strictEqual(invalid.length, 0);
});

test('reports duplicates and invalid lines', () => {
  const { duplicates, invalid } = parseEnv('A=1\nA=2\nnot a pair\n');
  assert.deepStrictEqual(duplicates, [{ key: 'A', line: 2 }]);
  assert.strictEqual(invalid[0].line, 3);
});

test('detects missing, extra and empty keys', () => {
  const r = checkEnv('A=1\nB=\nZ=9', 'A=\nB=\nC=');
  assert.deepStrictEqual(r.missing, ['C']);
  assert.deepStrictEqual(r.extra, ['Z']);
  assert.deepStrictEqual(r.empty, ['B']);
  assert.strictEqual(r.ok, false);
});

test('options control what fails', () => {
  assert.strictEqual(checkEnv('A=1\nZ=1', 'A=').ok, true);
  assert.strictEqual(checkEnv('A=1\nZ=1', 'A=', { allowExtra: false }).ok, false);
  assert.strictEqual(checkEnv('A=', 'A=', { allowEmpty: true }).ok, true);
});

test('CLI exit codes', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'envguard-'));
  fs.writeFileSync(path.join(dir, '.env.example'), 'A=\nB=\n');
  fs.writeFileSync(path.join(dir, '.env'), 'A=1\nB=2\n');
  const bin = path.join(__dirname, '..', 'bin', 'envguard.js');

  execFileSync(process.execPath, [bin], { cwd: dir, stdio: 'pipe' });

  fs.writeFileSync(path.join(dir, '.env'), 'A=1\n');
  assert.throws(
    () => execFileSync(process.execPath, [bin], { cwd: dir, stdio: 'pipe' }),
    (err) => err.status === 1
  );
  assert.throws(
    () => execFileSync(process.execPath, [bin, '--env', 'nope'], { cwd: dir, stdio: 'pipe' }),
    (err) => err.status === 2
  );
});
