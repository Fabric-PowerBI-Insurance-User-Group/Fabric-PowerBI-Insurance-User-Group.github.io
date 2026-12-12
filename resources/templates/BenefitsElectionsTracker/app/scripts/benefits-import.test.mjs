import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';

import { importTrustedWorkbooks } from '../packages/data/dist/benefits-import.js';
import { filterElections } from '../packages/shared/dist/index.js';

const reference = fileURLToPath(new URL('../../references/', import.meta.url));

async function fixtures() {
  const names = (await readdir(reference)).filter((name) => name.endsWith('.xlsx')).sort();
  return Promise.all(names.map(async (name) => ({ name, bytes: await readFile(path.join(reference, name)) })));
}

function modifyXml(file, entry, modify) {
  const zip = unzipSync(file.bytes);
  const old = strFromU8(zip[entry]);
  const updated = modify(old);
  assert.notEqual(updated, old, 'fixture mutation must change the XML');
  zip[entry] = strToU8(updated);
  return { name: file.name, bytes: Buffer.from(zipSync(zip)) };
}

test('imports all synthetic workbooks and retains explicit waivers', async () => {
  const result = await importTrustedWorkbooks(await fixtures());
  assert.deepEqual(result.diagnostics, []);
  assert.ok(result.dataset);
  assert.equal(result.dataset.employers.length, 3);
  assert.equal(result.dataset.employees.length, 58);
  assert.equal(result.dataset.elections.length, 290);
  assert.equal(new Set(result.dataset.elections.map((election) => election.coverageType)).size, 5);
  assert.deepEqual(new Set(result.dataset.elections.map((election) => election.effectiveDate)), new Set(['2027-02-01']));
  const waivers = result.dataset.elections.filter((election) => election.decision === 'Waived');
  assert.ok(waivers.length > 0);
  assert.ok(waivers.every((election) => !election.carrier && !election.plan));
});

test('skips identical workbooks rather than duplicating their records', async () => {
  const files = await fixtures();
  const result = await importTrustedWorkbooks([...files, files[0]]);
  assert.deepEqual(result.diagnostics, []);
  assert.equal(result.dataset?.elections.length, 290);
  assert.deepEqual(result.skippedIdenticalFiles, [files[0].name]);
});

test('rejects invalid files without returning a partial dataset', async () => {
  const files = await fixtures();
  const result = await importTrustedWorkbooks([...files, { name: 'invalid.xlsx', bytes: Buffer.from('not an xlsx') }]);
  assert.equal(result.dataset, null);
  assert.equal(result.diagnostics.length, 1);
  assert.equal(result.diagnostics[0].file, 'invalid.xlsx');
  assert.equal(result.diagnostics[0].message, 'Workbook could not be parsed.');
});

test('reports missing worksheets and headers with source context', async () => {
  const [file] = await fixtures();
  const missingSheet = modifyXml(file, 'xl/workbook.xml', (xml) => xml.replace('name="Employees"', 'name="Other"'));
  const result = await importTrustedWorkbooks([missingSheet]);
  assert.equal(result.dataset, null);
  assert.ok(result.diagnostics.some((issue) => issue.sheet === 'Employees' && issue.message === 'Required worksheet is missing.'));

  const missingColumn = modifyXml(file, 'xl/worksheets/sheet1.xml', (xml) => xml.replace('<x:v>Election ID</x:v>', '<x:v>Other ID</x:v>'));
  const columnResult = await importTrustedWorkbooks([missingColumn]);
  assert.equal(columnResult.dataset, null);
  assert.ok(columnResult.diagnostics.some((issue) => issue.sheet === 'Elections' && issue.row === 1 && issue.column === 'Election ID'));
});

test('rejects orphan employees and invalid dates with row diagnostics', async () => {
  const [file] = await fixtures();
  const orphan = modifyXml(file, 'xl/worksheets/sheet1.xml', (xml) => xml.replace(
    /(<x:c r="D2"[^>]*><x:v>)[^<]+/,
    '$1MISSING-EMPLOYEE',
  ));
  const result = await importTrustedWorkbooks([orphan]);
  assert.equal(result.dataset, null);
  assert.ok(result.diagnostics.some((issue) => issue.row === 2 && issue.column === 'Employee ID'));

  const invalidDate = modifyXml(file, 'xl/worksheets/sheet1.xml', (xml) => xml.replace(
    /<x:c r="L2"[^>]*><x:v>[^<]+<\/x:v><\/x:c>/,
    '<x:c r="L2" t="str"><x:v>02/01/2027</x:v></x:c>',
  ));
  const dateResult = await importTrustedWorkbooks([invalidDate]);
  assert.equal(dateResult.dataset, null);
  assert.ok(dateResult.diagnostics.some((issue) => issue.row === 2 && issue.column === 'Coverage Effective Date'));
});

test('rejects duplicate election identifiers and mismatched plans', async () => {
  const [file] = await fixtures();
  const duplicate = modifyXml(file, 'xl/worksheets/sheet1.xml', (xml) => {
    const first = xml.match(/<x:c r="A2"[^>]*><x:v>([^<]+)<\/x:v>/)?.[1];
    assert.ok(first);
    return xml.replace(/(<x:c r="A3"[^>]*><x:v>)[^<]+/, `$1${first}`);
  });
  const duplicateResult = await importTrustedWorkbooks([duplicate]);
  assert.equal(duplicateResult.dataset, null);
  assert.ok(duplicateResult.diagnostics.some((issue) => issue.row === 3 && issue.column === 'Election ID'));

  const badPlan = modifyXml(file, 'xl/worksheets/sheet1.xml', (xml) => xml.replace(
    /(<x:c r="H3"[^>]*><x:v>)[^<]+/,
    '$1NONEXISTENT PLAN',
  ));
  const planResult = await importTrustedWorkbooks([badPlan]);
  assert.equal(planResult.dataset, null);
  assert.ok(planResult.diagnostics.some((issue) => issue.row === 3 && issue.column === 'Plan Name'));
});

test('flags changed workbooks for the same employer rather than overwriting', async () => {
  const [file] = await fixtures();
  const changed = modifyXml(file, 'xl/worksheets/sheet1.xml', (xml) => xml.replace(
    '<x:v>Waiver Recorded</x:v>', '<x:v>New stage</x:v>',
  ));
  const result = await importTrustedWorkbooks([file, changed]);
  assert.equal(result.dataset, null);
  assert.ok(result.diagnostics.some((issue) => issue.message.includes('manual review')));
});

test('combines multiple filter values across dimensions without assigning carriers to waivers', async () => {
  const { dataset } = await importTrustedWorkbooks(await fixtures());
  assert.ok(dataset);
  const elections = dataset.elections;
  const sample = elections.find((election) => election.decision === 'Elected');
  assert.ok(sample);
  const filters = {
    employeeIds: [sample.employeeId, 'absent'],
    employerIds: [sample.employerId, 'absent'],
    carriers: [sample.carrier, 'absent'],
    coverageTypes: [sample.coverageType, 'absent'],
    effectiveDates: [sample.effectiveDate, '2028-01-01'],
    from: sample.effectiveDate,
    to: sample.effectiveDate,
  };
  const selected = filterElections(elections, filters);
  assert.ok(selected.some((election) => election.id === sample.id));
  assert.ok(selected.every((election) =>
    election.employeeId === sample.employeeId &&
    election.employerId === sample.employerId &&
    election.carrier === sample.carrier &&
    election.coverageType === sample.coverageType &&
    election.effectiveDate === sample.effectiveDate));
  assert.ok(selected.every((election) => election.decision !== 'Waived'));
  assert.equal(filterElections(elections, { ...filters, from: '2028-01-01', to: '2028-01-02' }).length, 0);
  assert.throws(() => filterElections(elections, { ...filters, from: '2027-02-30' }), /valid YYYY-MM-DD/);
  assert.throws(() => filterElections(elections, { ...filters, from: '2028-01-01', to: '2027-01-01' }), /starts after/);
});
