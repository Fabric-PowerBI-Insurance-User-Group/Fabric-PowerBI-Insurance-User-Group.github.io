import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { importTrustedWorkbooks } from '../packages/data/dist/benefits-import.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const reference = path.resolve(root, '..', 'references');
const files = [
  ['Cedar_Ridge_Manufacturing_Benefits_Elections_2027.xlsx', '91f8d6516123fc966ac92f99bb88910ca476e6933c024abda53a7b3344d72834'],
  ['Harborview_Consulting_Benefits_Elections_2027.xlsx', '2750046c8079da83dcfc473245ed68b807443dc719b70a7de497740cf4b396ed'],
  ['Summit_Valley_Services_Benefits_Elections_2027.xlsx', 'eabb5922167da0a795f178d445ac46036931b431042a678e7b828f3281ea77cc'],
];
const inputs = await Promise.all(files.map(async ([name, expected]) => {
  const bytes = await readFile(path.join(reference, name));
  if (createHash('sha256').update(bytes).digest('hex') !== expected) {
    throw new Error(`Synthetic fixture ${name} has changed; refusing to bundle it.`);
  }
  return { name, bytes };
}));
const result = await importTrustedWorkbooks(inputs);
if (!result.dataset) {
  throw new Error(`Synthetic fixture validation failed with ${result.diagnostics.length} diagnostic(s).`);
}
const dataset = result.dataset;
if (dataset.employers.length !== 3 || dataset.employees.length !== 58 ||
    dataset.elections.length !== 290 ||
    new Set(dataset.elections.map((item) => item.coverageType)).size !== 5 ||
    dataset.elections.some((item) => item.effectiveDate !== '2027-02-01')) {
  throw new Error('Synthetic fixture totals do not match the supplied fixture expectations.');
}
const target = path.join(root, 'packages', 'frontend', 'src', 'synthetic-data.json');
await writeFile(target, `${JSON.stringify(dataset)}\n`);
console.log(`Generated validated synthetic data: ${dataset.employees.length} employees, ${dataset.elections.length} elections.`);
