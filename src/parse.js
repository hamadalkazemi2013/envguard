'use strict';

/**
 * Parse the contents of a .env file into a Map of key -> value.
 * Supports comments, blank lines, `export` prefixes, and single/double quoted values.
 * Later duplicate keys are recorded so they can be reported.
 */
function parseEnv(text) {
  const values = new Map();
  const duplicates = [];
  const invalid = [];

  const lines = text.split(/\r?\n/);
  lines.forEach((raw, i) => {
    const line = raw.trim();
    if (line === '' || line.startsWith('#')) return;

    const match = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_.-]*)\s*=\s*(.*)$/);
    if (!match) {
      invalid.push({ line: i + 1, text: raw });
      return;
    }

    const key = match[1];
    let value = match[2];

    if (/^"/.test(value)) {
      const end = value.indexOf('"', 1);
      value = end === -1 ? value.slice(1) : value.slice(1, end);
      value = value.replace(/\\n/g, '\n');
    } else if (/^'/.test(value)) {
      const end = value.indexOf("'", 1);
      value = end === -1 ? value.slice(1) : value.slice(1, end);
    } else {
      // Strip trailing inline comments for unquoted values.
      const hash = value.search(/\s#/);
      if (hash !== -1) value = value.slice(0, hash);
      value = value.trim();
    }

    if (values.has(key)) duplicates.push({ key, line: i + 1 });
    values.set(key, value);
  });

  return { values, duplicates, invalid };
}

module.exports = { parseEnv };
