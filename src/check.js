'use strict';

const { parseEnv } = require('./parse');

/**
 * Compare an env file against an example/template file.
 * Returns a report; `ok` is false if anything should fail the check.
 */
function checkEnv(envText, exampleText, options = {}) {
  const { allowExtra = true, allowEmpty = false } = options;

  const env = parseEnv(envText);
  const example = parseEnv(exampleText);

  const missing = [...example.values.keys()].filter((k) => !env.values.has(k));
  const extra = [...env.values.keys()].filter((k) => !example.values.has(k));
  const empty = [...example.values.keys()].filter(
    (k) => env.values.has(k) && env.values.get(k) === ''
  );

  const ok =
    missing.length === 0 &&
    env.invalid.length === 0 &&
    (allowExtra || extra.length === 0) &&
    (allowEmpty || empty.length === 0);

  return {
    ok,
    missing,
    extra,
    empty,
    duplicates: env.duplicates,
    invalid: env.invalid,
  };
}

module.exports = { checkEnv };
