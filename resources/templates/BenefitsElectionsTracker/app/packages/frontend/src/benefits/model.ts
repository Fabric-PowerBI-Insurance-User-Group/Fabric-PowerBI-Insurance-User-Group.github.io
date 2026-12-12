import type { BenefitsDataset, Election, ElectionFilters } from '@rayfin-app/shared';
import syntheticData from '../synthetic-data.json';

export const dataset: BenefitsDataset = syntheticData;

export const emptyFilters = (): ElectionFilters => ({
  employeeIds: [], employerIds: [], carriers: [], coverageTypes: [],
  effectiveDates: [], from: null, to: null,
});

export const employeeName = (id: string) =>
  dataset.employees.find((employee) => employee.id === id)?.name ?? id;

export const employerName = (id: string) =>
  dataset.employers.find((employer) => employer.id === id)?.name.replaceAll('_', ' ') ?? id;

export function formatDate(date: string): string {
  return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${date}T00:00:00.000Z`));
}

export function statusTone(status: string): string {
  switch (status.toLowerCase()) {
    case 'carrier confirmed': return 'bg-success-soft text-success';
    case 'pending':
    case 'sent to carrier':
    case 'validated': return 'bg-warning-soft text-warning';
    case 'rejected':
    case 'attention required': return 'bg-danger-soft text-danger';
    default: return 'bg-muted text-muted-foreground';
  }
}

export function statusBar(status: string): string {
  switch (status.toLowerCase()) {
    case 'carrier confirmed': return 'bg-success';
    case 'pending': return 'bg-warning';
    case 'sent to carrier': return 'bg-awaiting';
    case 'validated': return 'bg-processing';
    case 'rejected':
    case 'attention required': return 'bg-danger';
    default: return 'bg-slate';
  }
}

export function compareDate(a: Election, b: Election): number {
  return a.effectiveDate.localeCompare(b.effectiveDate) || a.id.localeCompare(b.id);
}
