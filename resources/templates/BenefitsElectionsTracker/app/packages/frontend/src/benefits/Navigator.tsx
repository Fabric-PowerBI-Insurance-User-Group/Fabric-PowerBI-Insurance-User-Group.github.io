import { useState } from 'react';
import { ChevronDown, SlidersHorizontal, X } from 'lucide-react';
import type { ElectionFilters } from '@rayfin-app/shared';
import { dataset, employeeName, employerName, formatDate } from './model';

type MultiKey = 'employeeIds' | 'employerIds' | 'carriers' | 'coverageTypes' | 'effectiveDates';
type Option = { value: string; label: string };

function FilterMenu({ label, options, selected, onChange }: {
  label: string;
  options: Option[];
  selected: string[];
  onChange: (selected: string[]) => void;
}) {
  const [query, setQuery] = useState('');
  const visible = options.filter((option) => option.label.toLowerCase().includes(query.toLowerCase()));
  return (
    <details className="relative min-w-0">
      <summary className="list-none cursor-pointer">
        <span className="mb-100 block text-200">{label}</span>
        <span className="flex items-center justify-between gap-200 rounded-md border border-input bg-card px-300 py-200 text-300">
          <span className="truncate">{selected.length ? `${selected.length} selected` : 'All'}</span><ChevronDown size={16} aria-hidden="true" />
        </span>
      </summary>
      <div className="absolute right-0 z-20 mt-100 w-full min-w-56 rounded-lg border border-border bg-popover p-300 shadow-lg">
        <label className="sr-only" htmlFor={`search-${label}`}>Search {label}</label>
        <input id={`search-${label}`} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${label.toLowerCase()}`} className="w-full rounded-md border border-input bg-background px-200 py-100 text-300" />
        <div className="my-200 flex gap-300 text-200 text-primary">
          <button type="button" onClick={() => onChange(options.map((option) => option.value))}>Select all</button>
          <button type="button" onClick={() => onChange([])}>Clear</button>
        </div>
        <div className="max-h-60 overflow-y-auto">
          {visible.map((option) => (
            <label key={option.value} className="flex cursor-pointer items-center gap-200 rounded-md p-200 text-300 hover:bg-accent">
              <input type="checkbox" checked={selected.includes(option.value)} onChange={(event) =>
                onChange(event.target.checked ? [...selected, option.value] : selected.filter((item) => item !== option.value))} />
              <span>{option.label}</span>
            </label>
          ))}
          {!visible.length && <p className="p-200 text-300 text-muted-foreground">No matching options.</p>}
        </div>
      </div>
    </details>
  );
}

function options(values: string[], label: (value: string) => string = (value) => value, includeBlank = false): Option[] {
  return [...new Set(values)].filter((value) => includeBlank || Boolean(value)).map((value) => ({ value, label: label(value) }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

export function Navigator({ filters, onChange }: {
  filters: ElectionFilters;
  onChange: (filters: ElectionFilters) => void;
}) {
  const [dateError, setDateError] = useState('');
  const changeDate = (field: 'from' | 'to', value: string) => {
    const from = field === 'from' ? value || null : filters.from;
    const to = field === 'to' ? value || null : filters.to;
    if (from && to && from > to) {
      setDateError('The start date must be on or before the end date.');
      return;
    }
    setDateError('');
    onChange({ ...filters, effectiveDates: [], from, to });
  };
  const applyPreset = (preset: string) => {
    const now = new Date();
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    let end = new Date(start);
    if (preset === 'month') {
      start.setUTCDate(1);
      end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0));
    } else if (preset === '30' || preset === '90') {
      end.setUTCDate(end.getUTCDate() + Number(preset) - 1);
    } else {
      return;
    }
    setDateError('');
    onChange({ ...filters, effectiveDates: [], from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10) });
  };
  const dimensions: { key: MultiKey; label: string; options: Option[] }[] = [
    { key: 'employeeIds', label: 'Employee', options: options(dataset.elections.map((item) => item.employeeId), employeeName) },
    { key: 'employerIds', label: 'Employer', options: options(dataset.elections.map((item) => item.employerId), employerName) },
    { key: 'carriers', label: 'Insurance Carrier', options: options(dataset.elections.map((item) => item.carrier), (value) => value || 'No carrier', true) },
    { key: 'coverageTypes', label: 'Coverage Type', options: options(dataset.elections.map((item) => item.coverageType)) },
    { key: 'effectiveDates', label: 'Effective Date', options: options(dataset.elections.map((item) => item.effectiveDate), formatDate) },
  ];
  return (
    <section aria-labelledby="navigator-title" className="rounded-xl border border-border bg-navigator p-400">
      <div className="flex items-start gap-300">
        <SlidersHorizontal className="shrink-0 text-primary" aria-hidden="true" size={24} />
        <div><h2 id="navigator-title" className="text-500 font-semibold">Mission Navigator</h2>
          <p className="text-300 text-muted-foreground">Filter your data to explore election status and progress.</p></div>
      </div>
      <div className="mt-400 grid gap-300 sm:grid-cols-2 lg:grid-cols-5">
        {dimensions.map((dimension) => <FilterMenu key={dimension.key} label={dimension.label} options={dimension.options}
          selected={filters[dimension.key]} onChange={(values) => {
            setDateError('');
            onChange({ ...filters, [dimension.key]: values, ...(dimension.key === 'effectiveDates' && values.length ? { from: null, to: null } : {}) });
          }} />)}
      </div>
      <div className="mt-300 flex flex-wrap items-end gap-300">
        <label className="text-200">From date
          <input type="date" value={filters.from ?? ''} max={filters.to ?? undefined} onChange={(event) => changeDate('from', event.target.value)} className="mt-100 block rounded-md border border-input bg-card px-200 py-100 text-300" />
        </label>
        <label className="text-200">To date
          <input type="date" value={filters.to ?? ''} min={filters.from ?? undefined} onChange={(event) => changeDate('to', event.target.value)} className="mt-100 block rounded-md border border-input bg-card px-200 py-100 text-300" />
        </label>
        <label className="text-200">Date preset
          <select value="" onChange={(event) => applyPreset(event.target.value)} className="mt-100 block rounded-md border border-input bg-card px-200 py-100 text-300">
            <option value="">Choose period</option><option value="month">This month (UTC)</option><option value="30">Next 30 days (UTC)</option><option value="90">Next 90 days (UTC)</option>
          </select>
        </label>
        <button type="button" className="px-200 py-100 text-300 text-primary" onClick={() => { setDateError(''); onChange({ employeeIds: [], employerIds: [], carriers: [], coverageTypes: [], effectiveDates: [], from: null, to: null }); }}>Clear all</button>
      </div>
      {dateError && <p role="alert" className="mt-200 text-300 text-danger">{dateError}</p>}
    </section>
  );
}

export function FilterChips({ filters, onChange }: { filters: ElectionFilters; onChange: (filters: ElectionFilters) => void }) {
  const chips = [
    ...filters.employeeIds.map((value) => ({ key: 'employeeIds' as const, value, label: `Employee: ${employeeName(value)}` })),
    ...filters.employerIds.map((value) => ({ key: 'employerIds' as const, value, label: `Employer: ${employerName(value)}` })),
    ...filters.carriers.map((value) => ({ key: 'carriers' as const, value, label: `Carrier: ${value || 'No carrier'}` })),
    ...filters.coverageTypes.map((value) => ({ key: 'coverageTypes' as const, value, label: `Coverage: ${value}` })),
    ...filters.effectiveDates.map((value) => ({ key: 'effectiveDates' as const, value, label: `Date: ${formatDate(value)}` })),
  ];
  if (!chips.length && !filters.from && !filters.to) return null;
  return <div aria-label="Active filters" className="flex flex-wrap gap-200">
    {chips.map((chip) => <button key={`${chip.key}-${chip.value}`} type="button" aria-label={`Remove ${chip.label}`}
      onClick={() => onChange({ ...filters, [chip.key]: filters[chip.key].filter((value) => value !== chip.value) })}
      className="flex items-center gap-100 rounded-full border border-border bg-navigator px-300 py-100 text-200">{chip.label}<X size={14} /></button>)}
    {(filters.from || filters.to) && <button type="button" aria-label="Remove date range" onClick={() => onChange({ ...filters, from: null, to: null })}
      className="flex items-center gap-100 rounded-full border border-border bg-navigator px-300 py-100 text-200">Range: {filters.from ?? 'Any'} – {filters.to ?? 'Any'}<X size={14} /></button>}
  </div>;
}
