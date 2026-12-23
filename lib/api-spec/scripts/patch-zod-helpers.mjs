/**
 * Rewrites the zod helper calls orval emits into the forms this workspace's
 * zod understands, and fails loudly if any are left behind.
 *
 * Orval 8 emits `z.int()`, `z.email()` and `z.url()` — top-level helpers that
 * only exist from zod 4. This workspace is on zod 3.25.76 (see the `zod` entry
 * in pnpm-workspace.yaml's catalog), where the same constraints are spelled
 * `z.number().int()`, `z.string().email()` and `z.string().url()`.
 *
 * This runs as part of `pnpm run codegen`, after orval (prettier included) has
 * finished, so the committed file is byte-for-byte what a clean codegen
 * produces. Do not run it before orval's formatter: prettier would then rewrap
 * the longer calls and the generated file would differ from the one in git.
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const TARGET = path.resolve(here, '..', '..', 'api-zod', 'src', 'generated', 'api.ts');

/** Each orval-emitted helper and the zod 3 call that replaces it. */
const SUBSTITUTIONS = [
  { from: /zod\.int\(\)/g, to: 'zod.number().int()', label: 'zod.int()' },
  { from: /zod\.email\(\)/g, to: 'zod.string().email()', label: 'zod.email()' },
  { from: /zod\.url\(\)/g, to: 'zod.string().url()', label: 'zod.url()' },
];

const source = await readFile(TARGET, 'utf8');

let patched = source;
const counts = [];
for (const { from, to, label } of SUBSTITUTIONS) {
  const matches = patched.match(from);
  counts.push(`${label} → ${matches?.length ?? 0}`);
  patched = patched.replace(from, to);
}

// A helper this script does not know about would typecheck-fail downstream
// with a baffling TS2339; name it here instead.
const unknown = [
  ...new Set(
    [...patched.matchAll(/zod\.([A-Za-z0-9_]+)\(/g)]
      .map((m) => m[1])
      .filter((name) => ['int', 'email', 'url'].includes(name)),
  ),
];
if (unknown.length > 0) {
  throw new Error(
    `patch-zod-helpers: substitution left zod.${unknown.join('(), zod.')}() in ${TARGET}`,
  );
}

if (patched !== source) {
  await writeFile(TARGET, patched);
}

console.log(`patch-zod-helpers: ${counts.join(', ')} in ${path.relative(process.cwd(), TARGET)}`);
