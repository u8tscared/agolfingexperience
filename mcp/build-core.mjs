// Recopie les règles métier de assets/store.js (destinations, quote(), buildDays(), seed())
// dans la fonction edge, pour que Claude calcule exactement les mêmes montants que le site.
// Usage : node mcp/build-core.mjs
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../assets/store.js', import.meta.url), 'utf8').split('\n');
const a = src.findIndex(l => l.startsWith("const pad="));
const b = src.findIndex(l => l.startsWith('/* stockage'));
if (a < 0 || b < 0) throw new Error('store.js : repères introuvables');
const body = src.slice(a, b).join('\n');
const out = `// GÉNÉRÉ par mcp/build-core.mjs depuis assets/store.js — ne pas modifier à la main.
// deno-lint-ignore-file
${body}
export { DEST, OFFERS, TEAM, STATUS, SL, OPTS, quote, buildDays, seed, iso, parse, addDays, today, eur, fmtD, uid };
`;
fs.writeFileSync(new URL('../supabase/functions/agolfing-mcp/core.js', import.meta.url), out);
console.log('core.js', out.length, 'octets');
