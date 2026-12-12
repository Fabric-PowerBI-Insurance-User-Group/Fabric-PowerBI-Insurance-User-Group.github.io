import { createHash } from 'node:crypto';
import readWorkbook, { type CellValue, type Row, type Sheet } from 'read-excel-file/node';
import type { BenefitsDataset, Employee, Source } from '@rayfin-app/shared';

export interface WorkbookInput {
  name: string;
  bytes: Buffer;
}

export interface Diagnostic extends Source {
  column: string;
  message: string;
}

export interface ImportResult {
  dataset: BenefitsDataset | null;
  diagnostics: Diagnostic[];
  skippedIdenticalFiles: string[];
}

const headers = {
  Elections: [
    'Election ID', 'Employer ID', 'Employer', 'Employee ID', 'Employee Name',
    'Coverage Type', 'Insurance Carrier', 'Plan Name', 'Election Decision',
    'Election Status', 'Processing Stage', 'Coverage Effective Date',
    'Submitted Date', 'Carrier Sent Date', 'Carrier Confirmed Date',
    'Exception Type', 'Action Owner', 'Last Updated',
  ],
  Employees: ['Employee ID', 'Employee Name', 'Employer ID', 'Employer', 'Enrollment Summary'],
  'Plan Offerings': ['Employer ID', 'Employer', 'Coverage Type', 'Carrier', 'Plan Name', 'Annual Enrollment Effective Date'],
} as const;

type SheetName = keyof typeof headers;
type IndexedRow = { cells: Row; source: Source; columns: Map<string, number> };

const normalized = (value: string) => value.trim().replace(/\s+/g, ' ').toLowerCase();
const empty = (value: CellValue | null | undefined) => value === null || value === undefined || value === '';

function text(value: CellValue | null | undefined): string {
  return typeof value === 'string' ? value.trim() : '';
}

function dateOnly(value: CellValue | null | undefined): string | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value.trim())) return null;
  const date = value.trim();
  const parsed = new Date(`${date}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date ? null : date;
}

function rowsForSheet(file: string, sheets: Sheet[], name: SheetName, diagnostics: Diagnostic[]): IndexedRow[] {
  const matches = sheets.filter((sheet) => normalized(sheet.sheet) === normalized(name));
  if (matches.length !== 1) {
    diagnostics.push({ file, sheet: name, row: 1, column: '', message: matches.length ? 'Ambiguous worksheet name.' : 'Required worksheet is missing.' });
    return [];
  }
  const sheet = matches[0];
  const first = sheet.data[0] ?? [];
  const columns = new Map<string, number>();
  first.forEach((value, index) => {
    const key = normalized(text(value));
    if (!key) return;
    if (columns.has(key)) diagnostics.push({ file, sheet: sheet.sheet, row: 1, column: text(value), message: 'Duplicate header.' });
    else columns.set(key, index);
  });
  for (const header of headers[name]) {
    if (!columns.has(normalized(header))) diagnostics.push({ file, sheet: sheet.sheet, row: 1, column: header, message: 'Required column is missing.' });
  }
  return sheet.data.slice(1).flatMap((cells, index) =>
    cells.every(empty) ? [] : [{ cells, columns, source: { file, sheet: sheet.sheet, row: index + 2 } }],
  );
}

function readText(row: IndexedRow, column: string, diagnostics: Diagnostic[], required = true): string {
  const value = row.cells[row.columns.get(normalized(column)) ?? -1];
  const result = text(value);
  if (required && !result) diagnostics.push({ ...row.source, column, message: 'A nonblank text value is required.' });
  else if (!empty(value) && !result) diagnostics.push({ ...row.source, column, message: 'Expected a text value.' });
  return result;
}

function readDate(row: IndexedRow, column: string, diagnostics: Diagnostic[], required = true): string | null {
  const value = row.cells[row.columns.get(normalized(column)) ?? -1];
  if (!required && empty(value)) return null;
  const result = dateOnly(value);
  if (!result) diagnostics.push({ ...row.source, column, message: 'Expected an unambiguous date.' });
  return result;
}

function readTimestamp(row: IndexedRow, column: string, diagnostics: Diagnostic[]): string | null {
  const value = row.cells[row.columns.get(normalized(column)) ?? -1];
  if (empty(value)) return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString();
  const date = dateOnly(value);
  if (date) return `${date}T00:00:00.000Z`;
  diagnostics.push({ ...row.source, column, message: 'Expected an unambiguous date or timestamp.' });
  return null;
}

/**
 * Offline parser for trusted synthetic fixtures. It is not an upload endpoint:
 * archive expansion limits and production authorization are not implemented.
 */
export async function importTrustedWorkbooks(inputs: WorkbookInput[]): Promise<ImportResult> {
  const diagnostics: Diagnostic[] = [];
  const skippedIdenticalFiles: string[] = [];
  const dataset: BenefitsDataset = { employers: [], employees: [], offerings: [], elections: [] };
  const checksums = new Set<string>();
  const electionIds = new Set<string>();
  const employeeIds = new Set<string>();
  const employerIds = new Set<string>();

  if (inputs.length === 0) {
    diagnostics.push({ file: '', sheet: '', row: 0, column: '', message: 'At least one workbook is required.' });
  }

  for (const input of inputs) {
    if (!input.name.toLowerCase().endsWith('.xlsx') || input.bytes.length > 10 * 1024 * 1024) {
      diagnostics.push({ file: input.name, sheet: '', row: 0, column: '', message: 'Expected an .xlsx file of at most 10 MiB.' });
      continue;
    }
    const checksum = createHash('sha256').update(input.bytes).digest('hex');
    if (checksums.has(checksum)) {
      skippedIdenticalFiles.push(input.name);
      continue;
    }
    checksums.add(checksum);
    let sheets: Sheet[];
    try {
      sheets = await readWorkbook(input.bytes);
    } catch {
      diagnostics.push({ file: input.name, sheet: '', row: 0, column: '', message: 'Workbook could not be parsed.' });
      continue;
    }
    const firstIssue = diagnostics.length;
    const electionRows = rowsForSheet(input.name, sheets, 'Elections', diagnostics);
    const employeeRows = rowsForSheet(input.name, sheets, 'Employees', diagnostics);
    const offeringRows = rowsForSheet(input.name, sheets, 'Plan Offerings', diagnostics);
    if (diagnostics.length !== firstIssue) continue;

    const employerNames = new Map<string, Set<string>>();
    for (const row of [...employeeRows, ...offeringRows, ...electionRows]) {
      const id = readText(row, 'Employer ID', diagnostics);
      const name = readText(row, 'Employer', diagnostics);
      if (id && name) {
        const names = employerNames.get(id) ?? new Set<string>();
        names.add(name);
        employerNames.set(id, names);
      }
    }
    if (employerNames.size !== 1 || [...employerNames.values()].some((names) => names.size !== 1)) {
      diagnostics.push({ file: input.name, sheet: '', row: 0, column: 'Employer ID', message: 'Workbook must contain exactly one consistent employer.' });
      continue;
    }
    const [employerId, names] = [...employerNames.entries()][0];
    if (employerIds.has(employerId)) {
      diagnostics.push({ file: input.name, sheet: '', row: 0, column: 'Employer ID', message: 'Multiple different workbooks have the same employer ID; manual review is required.' });
      continue;
    }
    employerIds.add(employerId);
    dataset.employers.push({ id: employerId, name: [...names][0] });

    const employees = new Map<string, Employee>();
    for (const row of employeeRows) {
      const employee: Employee = {
        id: readText(row, 'Employee ID', diagnostics),
        name: readText(row, 'Employee Name', diagnostics),
        employerId,
        source: row.source,
      };
      if (employee.id && (employees.has(employee.id) || employeeIds.has(employee.id))) {
        diagnostics.push({ ...row.source, column: 'Employee ID', message: 'Duplicate employee ID.' });
      } else if (employee.id) {
        employees.set(employee.id, employee);
        employeeIds.add(employee.id);
        dataset.employees.push(employee);
      }
    }
    const offerings = new Set<string>();
    const datedOfferings = new Set<string>();
    const offeringKey = (coverage: string, carrier: string, plan: string) => JSON.stringify([coverage, carrier, plan].map(normalized));
    for (const row of offeringRows) {
      const coverageType = readText(row, 'Coverage Type', diagnostics);
      const carrier = readText(row, 'Carrier', diagnostics);
      const plan = readText(row, 'Plan Name', diagnostics);
      const effectiveDate = readDate(row, 'Annual Enrollment Effective Date', diagnostics);
      const key = offeringKey(coverageType, carrier, plan);
      const datedKey = JSON.stringify([key, effectiveDate]);
      if (datedOfferings.has(datedKey)) diagnostics.push({ ...row.source, column: 'Plan Name', message: 'Duplicate plan offering.' });
      datedOfferings.add(datedKey);
      offerings.add(key);
      if (effectiveDate) dataset.offerings.push({ employerId, coverageType, carrier, plan, effectiveDate, source: row.source });
    }
    for (const row of electionRows) {
      const id = readText(row, 'Election ID', diagnostics);
      const employeeId = readText(row, 'Employee ID', diagnostics);
      const employeeName = readText(row, 'Employee Name', diagnostics);
      const coverageType = readText(row, 'Coverage Type', diagnostics);
      const decision = readText(row, 'Election Decision', diagnostics);
      const carrier = readText(row, 'Insurance Carrier', diagnostics, normalized(decision) === 'elected');
      const plan = readText(row, 'Plan Name', diagnostics, normalized(decision) === 'elected');
      const status = readText(row, 'Election Status', diagnostics);
      const stage = readText(row, 'Processing Stage', diagnostics);
      const effectiveDate = readDate(row, 'Coverage Effective Date', diagnostics);
      const submittedDate = readDate(row, 'Submitted Date', diagnostics, false);
      const sentDate = readDate(row, 'Carrier Sent Date', diagnostics, false);
      const confirmedDate = readDate(row, 'Carrier Confirmed Date', diagnostics, false);
      const lastUpdated = readTimestamp(row, 'Last Updated', diagnostics);
      const exception = readText(row, 'Exception Type', diagnostics, false);
      const actionOwner = readText(row, 'Action Owner', diagnostics, false);
      if (id && electionIds.has(id)) diagnostics.push({ ...row.source, column: 'Election ID', message: 'Duplicate election ID.' });
      electionIds.add(id);
      const employee = employees.get(employeeId);
      if (!employee || employee.name !== employeeName) diagnostics.push({ ...row.source, column: 'Employee ID', message: 'Election does not match an employee in this employer.' });
      if (!['elected', 'waived'].includes(normalized(decision))) diagnostics.push({ ...row.source, column: 'Election Decision', message: 'Expected Elected or Waived.' });
      if (normalized(decision) === 'elected' && !offerings.has(offeringKey(coverageType, carrier, plan))) diagnostics.push({ ...row.source, column: 'Plan Name', message: 'Elected plan does not match an employer offering.' });
      if (normalized(decision) === 'waived' && (carrier || plan)) diagnostics.push({ ...row.source, column: 'Election Decision', message: 'Waived election unexpectedly contains a carrier or plan.' });
      if ((submittedDate && sentDate && sentDate < submittedDate) || (sentDate && confirmedDate && confirmedDate < sentDate)) diagnostics.push({ ...row.source, column: 'Carrier Confirmed Date', message: 'Processing dates are out of order.' });
      if (effectiveDate) dataset.elections.push({ id, employerId, employeeId, coverageType, carrier, plan, decision, status, stage, effectiveDate, submittedDate, sentDate, confirmedDate, exception, actionOwner, lastUpdated, source: row.source });
    }
  }
  return { dataset: diagnostics.length ? null : dataset, diagnostics, skippedIdenticalFiles };
}
