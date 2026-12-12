import { useMemo, useState } from 'react';
import { CheckCircle2, Circle, FileText } from 'lucide-react';
import type { Election } from '@rayfin-app/shared';
import { employeeName, employerName, formatDate, statusTone } from './model';

type SortKey = 'employee' | 'employer' | 'coverage' | 'carrier' | 'plan' | 'status' | 'date';
const columns: { key: SortKey; label: string }[] = [
  { key: 'employee', label: 'Employee' }, { key: 'employer', label: 'Employer' },
  { key: 'coverage', label: 'Coverage Type' }, { key: 'carrier', label: 'Carrier' },
  { key: 'plan', label: 'Plan' }, { key: 'status', label: 'Election Status' },
  { key: 'date', label: 'Effective Date' },
];
const pageSize = 10;

function valueFor(election: Election, key: SortKey): string {
  switch (key) {
    case 'employee': return employeeName(election.employeeId);
    case 'employer': return employerName(election.employerId);
    case 'coverage': return election.coverageType;
    case 'carrier': return election.carrier;
    case 'plan': return election.plan;
    case 'status': return election.status;
    case 'date': return election.effectiveDate;
  }
}

function ElectionDetail({ election }: { election: Election }) {
  const stages = [
    { label: 'Submitted', complete: Boolean(election.submittedDate) },
    { label: 'Validated', complete: election.stage.toLowerCase() === 'validated' },
    { label: 'Sent to Carrier', complete: Boolean(election.sentDate) },
    { label: 'Carrier Confirmed', complete: Boolean(election.confirmedDate) && election.status.toLowerCase() === 'carrier confirmed' },
    { label: 'Coverage Effective', complete: false },
  ];
  return <section aria-label="Selected election details" className="rounded-xl border border-border bg-card p-400">
    <h3 className="text-400 font-semibold">{employeeName(election.employeeId)}</h3>
    <p className="text-200 text-muted-foreground">Employee ID: {election.employeeId}</p>
    <dl className="mt-400 grid grid-cols-2 gap-300 text-300">
      {[
        ['Employer', employerName(election.employerId)], ['Coverage', election.coverageType],
        ['Carrier', election.carrier || 'Not applicable'], ['Plan', election.plan || 'Not applicable'],
        ['Status', election.status], ['Effective date', formatDate(election.effectiveDate)],
      ].map(([label, value]) => <div key={label}><dt className="text-200 text-muted-foreground">{label}</dt><dd className="font-medium">{value}</dd></div>)}
    </dl>
    <h4 className="mt-600 text-300 font-semibold">Processing trajectory</h4>
    <p className="mt-100 text-200 text-muted-foreground">Source stage: {election.stage}</p>
    {election.decision.toLowerCase() === 'waived'
      ? <p className="mt-300 rounded-lg bg-muted p-300 text-300">Waiver recorded. Carrier processing does not apply.</p>
      : <ol className="mt-300 space-y-200">
        {stages.map((stage) => <li key={stage.label} className="flex items-center gap-200 text-300">
          {stage.complete ? <CheckCircle2 size={17} className="text-success" aria-hidden="true" /> : <Circle size={17} className="text-slate" aria-hidden="true" />}
          {stage.label}: {stage.complete ? 'reported' : 'not evidenced'}
        </li>)}
      </ol>}
    {election.exception && <div className="mt-400 rounded-lg bg-danger-soft p-300 text-300 text-danger">
      <strong>Reported exception:</strong> {election.exception}
      {election.actionOwner && <p>Action owner: {election.actionOwner}</p>}
    </div>}
  </section>;
}

export function Records({ elections, initialSelection, scope, clearScope }: {
  elections: Election[];
  initialSelection: string | null;
  scope: string | null;
  clearScope: () => void;
}) {
  const [selectedId, setSelectedId] = useState(initialSelection);
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('employee');
  const [ascending, setAscending] = useState(true);
  const [page, setPage] = useState(0);
  const sorted = useMemo(() => elections.filter((election) =>
    [...columns.map((column) => valueFor(election, column.key)), election.employeeId].some((value) => value.toLowerCase().includes(query.toLowerCase())),
  ).sort((a, b) => (ascending ? 1 : -1) * valueFor(a, sortKey).localeCompare(valueFor(b, sortKey)) || a.id.localeCompare(b.id)), [elections, query, sortKey, ascending]);
  const currentPage = Math.min(page, Math.max(0, Math.ceil(sorted.length / pageSize) - 1));
  const selected = elections.find((election) => election.id === selectedId);
  return <section aria-labelledby="records-title">
    <div className="mb-400 flex items-center gap-300"><FileText className="text-primary" aria-hidden="true" /><div>
      <h2 id="records-title" className="text-500 font-semibold">Election Records</h2>
      <p className="text-300 text-muted-foreground">Explore employee benefit election records.</p>
    </div></div>
    {scope && <div className="mb-300 flex flex-wrap items-center gap-200 text-300"><span>Drill-down: {scope}</span><button type="button" className="text-primary" onClick={clearScope}>Clear drill-down</button></div>}
    <div className="grid gap-400 xl:grid-cols-5">
      <section aria-label="Election table" className="min-w-0 rounded-xl border border-border bg-card p-300 xl:col-span-3">
        <div className="flex flex-wrap items-center justify-between gap-200 p-100">
          <h3 className="text-300 font-semibold">Election Records ({sorted.length})</h3>
          <label className="text-200">Search records <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(0); }} className="ml-200 rounded-md border border-input bg-background p-200 text-300" /></label>
        </div>
        <div className="mt-300 overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-200">
            <thead className="bg-muted"><tr>{columns.map((column) => <th key={column.key} scope="col" className="p-200">
              <button type="button" onClick={() => { setAscending(sortKey === column.key ? !ascending : true); setSortKey(column.key); setPage(0); }}>
                {column.label}{sortKey === column.key ? (ascending ? ' ↑' : ' ↓') : ''}
              </button>
            </th>)}</tr></thead>
            <tbody>{sorted.slice(currentPage * pageSize, (currentPage + 1) * pageSize).map((election) =>
              <tr key={election.id} className="border-t border-border">
                <td className="p-200"><button type="button" aria-label={`Select ${employeeName(election.employeeId)}, ${election.coverageType}, ${election.status}`} aria-pressed={selectedId === election.id} onClick={() => setSelectedId(election.id)} className="text-left font-semibold text-primary">{employeeName(election.employeeId)}</button></td>
                <td className="p-200">{employerName(election.employerId)}</td><td className="p-200">{election.coverageType}</td>
                <td className="p-200">{election.carrier || '—'}</td><td className="p-200">{election.plan || '—'}</td>
                <td className="p-200"><span className={`rounded-full px-200 py-100 ${statusTone(election.status)}`}>{election.status}</span></td>
                <td className="whitespace-nowrap p-200">{formatDate(election.effectiveDate)}</td>
              </tr>)}</tbody>
          </table>
          {!sorted.length && <p className="p-400 text-300 text-muted-foreground">No elections match the current search and filters.</p>}
        </div>
        <div className="mt-300 flex items-center justify-between gap-200 text-200">
          <span>Page {currentPage + 1} of {Math.max(1, Math.ceil(sorted.length / pageSize))}</span>
          <div className="flex gap-200"><button type="button" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)} className="rounded-md border border-border px-300 py-100 disabled:opacity-40">Previous</button>
            <button type="button" disabled={(currentPage + 1) * pageSize >= sorted.length} onClick={() => setPage(currentPage + 1)} className="rounded-md border border-border px-300 py-100 disabled:opacity-40">Next</button></div>
        </div>
      </section>
      <div className="xl:col-span-2">{selected ? <ElectionDetail election={selected} /> : <div className="rounded-xl border border-border bg-card p-400 text-300 text-muted-foreground">Select an election to see its details.</div>}</div>
    </div>
  </section>;
}
