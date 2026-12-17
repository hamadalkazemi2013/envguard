#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { checkEnv } = require('../src/check');

const HELP = `envguard - check your .env against .env.example

Usage:
  envguard [options]

Options:
  -e, --env <file>       env file to check        (default: .env)
  -x, --example <file>   template file            (default: .env.example)
      --strict           fail on keys not in the example
      --allow-empty      do not fail on empty values
      --json             print the report as JSON
  -h, --help             show this help
  -v, --version          show version

Exit codes: 0 = ok, 1 = problems found, 2 = usage or file error`;

function parseArgs(argv) {
  const opts = { env: '.env', example: '.env.example', strict: false, allowEmpty: false, json: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => {
      const v = argv[++i];
      if (v === undefined) throw new Error(`${a} needs a value`);
      return v;
    };
    switch (a) {
      case '-e': case '--env': opts.env = next(); break;
      case '-x': case '--example': opts.example = next(); break;
      case '--strict': opts.strict = true; break;
      case '--allow-empty': opts.allowEmpty = true; break;
      case '--json': opts.json = true; break;
      case '-h': case '--help': opts.help = true; break;
      case '-v': case '--version': opts.version = true; break;
      default: throw new Error(`unknown option: ${a}`);
    }
  }
  return opts;
}

function read(file) {
  try {
    return fs.readFileSync(path.resolve(file), 'utf8');
  } catch (err) {
    throw new Error(`cannot read ${file}: ${err.code || err.message}`);
  }
}

function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`envguard: ${err.message}\n\n${HELP}`);
    return 2;
  }

  if (opts.help) { console.log(HELP); return 0; }
  if (opts.version) { console.log(require('../package.json').version); return 0; }

  let report;
  try {
    report = checkEnv(read(opts.env), read(opts.example), {
      allowExtra: !opts.strict,
      allowEmpty: opts.allowEmpty,
    });
  } catch (err) {
    console.error(`envguard: ${err.message}`);
    return 2;
  }

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
    return report.ok ? 0 : 1;
  }

  const lines = [];
  report.missing.forEach((k) => lines.push(`  missing   ${k}`));
  if (!opts.allowEmpty) report.empty.forEach((k) => lines.push(`  empty     ${k}`));
  report.extra.forEach((k) => lines.push(`  ${opts.strict ? 'extra  ' : 'extra? '}   ${k}`));
  report.duplicates.forEach((d) => lines.push(`  duplicate ${d.key} (line ${d.line})`));
  report.invalid.forEach((d) => lines.push(`  invalid   line ${d.line}: ${d.text.trim()}`));

  if (report.ok) {
    console.log(`envguard: ${opts.env} matches ${opts.example}`);
    if (lines.length) console.log(lines.join('\n'));
  } else {
    console.error(`envguard: ${opts.env} does not match ${opts.example}`);
    console.error(lines.join('\n'));
  }
  return report.ok ? 0 : 1;
}

process.exitCode = main();
