export interface Source {
  file: string;
  sheet: string;
  row: number;
}

export interface Employer {
  id: string;
  name: string;
}

export interface Employee {
  id: string;
  name: string;
  employerId: string;
  source: Source;
}

export interface PlanOffering {
  employerId: string;
  coverageType: string;
  carrier: string;
  plan: string;
  effectiveDate: string;
  source: Source;
}

export interface Election {
  id: string;
  employerId: string;
  employeeId: string;
  coverageType: string;
  carrier: string;
  plan: string;
  decision: string;
  status: string;
  stage: string;
  effectiveDate: string;
  submittedDate: string | null;
  sentDate: string | null;
  confirmedDate: string | null;
  exception: string;
  actionOwner: string;
  lastUpdated: string | null;
  source: Source;
}

export interface BenefitsDataset {
  employers: Employer[];
  employees: Employee[];
  offerings: PlanOffering[];
  elections: Election[];
}

export interface ElectionFilters {
  employeeIds: string[];
  employerIds: string[];
  carriers: string[];
  coverageTypes: string[];
  effectiveDates: string[];
  from: string | null;
  to: string | null;
}

export function filterElections(elections: Election[], filters: ElectionFilters): Election[] {
  for (const date of [...filters.effectiveDates, filters.from, filters.to]) {
    if (date === null) continue;
    const parsed = new Date(`${date}T00:00:00.000Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
      throw new Error('Effective-date filters must use valid YYYY-MM-DD dates.');
    }
  }
  if (filters.from && filters.to && filters.from > filters.to) {
    throw new Error('The effective-date range starts after it ends.');
  }
  const includes = (selected: string[], value: string) => selected.length === 0 || selected.includes(value);
  return elections.filter((election) =>
    includes(filters.employeeIds, election.employeeId) &&
    includes(filters.employerIds, election.employerId) &&
    includes(filters.carriers, election.carrier) &&
    includes(filters.coverageTypes, election.coverageType) &&
    includes(filters.effectiveDates, election.effectiveDate) &&
    (!filters.from || election.effectiveDate >= filters.from) &&
    (!filters.to || election.effectiveDate <= filters.to),
  );
}

export function isConfirmed(election: Election): boolean {
  return election.decision.toLowerCase() === 'elected' &&
    election.status.toLowerCase() === 'carrier confirmed';
}

export function isPending(election: Election): boolean {
  return election.decision.toLowerCase() === 'elected' &&
    ['pending', 'validated', 'sent to carrier'].includes(election.status.toLowerCase());
}

export function needsAttention(election: Election): boolean {
  return Boolean(election.exception) &&
    ['rejected', 'attention required'].includes(election.status.toLowerCase());
}

export function summarizeElections(elections: Election[]) {
  return {
    employees: new Set(elections.map((election) => election.employeeId)).size,
    records: new Set(elections.map((election) => election.id)).size,
    confirmed: elections.filter(isConfirmed).length,
    pending: elections.filter(isPending).length,
    attention: elections.filter(needsAttention).length,
  };
}
