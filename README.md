# envguard

Catch a missing environment variable before your app crashes in CI or production.

`envguard` compares your `.env` with `.env.example` and tells you what's missing, empty, duplicated or malformed. It has no dependencies and runs on Node 18+.

```
$ npx envguard
envguard: .env does not match .env.example
  missing   STRIPE_SECRET_KEY
  empty     DATABASE_URL
  duplicate PORT (line 7)
```

## Install

```sh
npm install --save-dev envguard
# or run it once
npx envguard
```

## Usage

```
envguard [options]

  -e, --env <file>       env file to check        (default: .env)
  -x, --example <file>   template file            (default: .env.example)
      --strict           fail on keys not in the example
      --allow-empty      do not fail on empty values
      --json             print the report as JSON
```

Exit codes: `0` ok, `1` problems found, `2` usage or file error.

### Check before starting your app

```json
{
  "scripts": {
    "prestart": "envguard",
    "start": "node server.js"
  }
}
```

### Use it from code

```js
const { checkEnv } = require('envguard');
const fs = require('fs');

const report = checkEnv(
  fs.readFileSync('.env', 'utf8'),
  fs.readFileSync('.env.example', 'utf8'),
  { allowExtra: true, allowEmpty: false }
);
// { ok, missing, extra, empty, duplicates, invalid }
```

## What it understands

- `# comments` and blank lines
- `export KEY=value`
- `"double"` and `'single'` quoted values (`#` inside quotes is kept)
- inline comments after unquoted values: `KEY=value # note`

## Contributing

Issues and pull requests are welcome. Run the tests with `npm test`.

## License

MIT
