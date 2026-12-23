// Copies the planner code shared by both apps from the frontend (source of truth) to the backend.
//   node scripts/sync-shared.mjs          write the backend copies
//   node scripts/sync-shared.mjs --check  exit 1 if they are out of date
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILES = [
  {
    from: 'frontend/src/lib/types.ts',
    to: 'backend/src/common/types.ts',
    header: '// NOTE: this file is shared verbatim with frontend/src/lib/types.ts — keep them identical.',
  },
  {
    from: 'frontend/src/lib/geo.ts',
    to: 'backend/src/common/geo.ts',
    header: '// NOTE: this file is shared verbatim with frontend/src/lib/geo.ts — keep them identical.',
  },
  {
    from: 'frontend/src/lib/packing.ts',
    to: 'backend/src/packing/packing.engine.ts',
    header: '// NOTE: shared with frontend/src/lib/packing.ts (only the import paths differ) — keep in sync.',
    imports: [
      ["from './types'", "from '../common/types'"],
      ["from './geo'", "from '../common/geo'"],
      ["from './id'", "from '../common/id'"],
    ],
  },
];

const check = process.argv.includes('--check');
let stale = 0;
for (const f of FILES) {
  const lines = readFileSync(join(root, f.from), 'utf8').split('\n');
  lines[0] = f.header;
  let out = lines.join('\n');
  for (const [a, b] of f.imports || []) out = out.split(a).join(b);
  const target = join(root, f.to);
  const current = readFileSync(target, 'utf8');
  if (current === out) continue;
  stale += 1;
  if (check) console.error(`out of date: ${f.to}`);
  else {
    writeFileSync(target, out);
    console.log(`updated ${f.to}`);
  }
}
if (check && stale) process.exit(1);
if (!stale) console.log('shared files already in sync');
