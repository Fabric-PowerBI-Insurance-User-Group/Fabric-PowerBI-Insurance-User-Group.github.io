import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock3, FileText, Users } from 'lucide-react';
import { isConfirmed, isPending, needsAttention, summarizeElections, type Election } from '@rayfin-app/shared';
import { employeeName, employerName, formatDate, statusBar } from './model';

type ViewAs = 'Employee' | 'Employer' | 'Carrier' | 'Coverage Type' | 'Effective Date';
const choices: ViewAs[] = ['Employee', 'Employer', 'Carrier', 'Coverage Type', 'Effective Date'];

function groupLabel(election: Election, group: ViewAs): string {
  switch (group) {
    case 'Employee': return `${employeeName(election.employeeId)} (${election.employeeId})`;
    case 'Employer': return `${employerName(election.employerId)} (${election.employerId})`;
    case 'Carrier': return election.carrier || 'No carrier';
    case 'Coverage Type': return election.coverageType;
    case 'Effective Date': return formatDate(election.effectiveDate);
  }
}

export function Dashboard({ elections, drillDown }: {
  elections: Election[];
  drillDown: (title: string, records: Election[]) => void;
}) {
  const [viewAs, setViewAs] = useState<ViewAs>('Carrier');
  const summary = summarizeElections(elections);
  const metrics = [
    { label: 'Unique employees', value: summary.employees, Icon: Users, records: elections },
    { label: 'Election records', value: summary.records, Icon: FileText, records: elections },
    { label: 'Confirmed', value: summary.confirmed, Icon: CheckCircle2, records: elections.filter(isConfirmed) },
    { label: 'Pending', value: summary.pending, Icon: Clock3, records: elections.filter(isPending) },
    { label: 'Needs attention', value: summary.attention, Icon: AlertTriangle, records: elections.filter(needsAttention) },
  ];
  const groups = useMemo(() => {
    const map = new Map<string, Map<string, Election[]>>();
    for (const election of elections) {
      const label = groupLabel(election, viewAs);
      const statuses = map.get(label) ?? new Map<string, Election[]>();
      statuses.set(election.status, [...(statuses.get(election.status) ?? []), election]);
      map.set(label, statuses);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [elections, viewAs]);
  const maxGroup = Math.max(1, ...groups.map(([, statuses]) => [...statuses.values()].reduce((sum, records) => sum + records.length, 0)));
  const statuses = [...new Set(elections.map((election) => election.status))].sort();
  const stages = [
    { label: 'Submitted', values: ['submitted'] },
    { label: 'Validated', values: ['validated'] },
    { label: 'Sent to Carrier', values: ['sent to carrier'] },
    { label: 'Carrier Confirmed', values: ['carrier confirmed'] },
    { label: 'Coverage Effective', values: [] },
  ];

  return <>
    <section aria-label="Election summary" className="grid gap-300 sm:grid-cols-2 xl:grid-cols-5">
      {metrics.map(({ label, value, Icon, records }) => (
        <button key={label} type="button" onClick={() => drillDown(label, records)}
          className="flex items-center gap-300 rounded-xl border border-border bg-card p-400 text-left hover:border-primary focus-visible:outline-2 focus-visible:outline-primary">
          <span className="rounded-full bg-navigator p-300 text-primary"><Icon aria-hidden="true" size={22} /></span>
          <span><span className="block text-300 text-muted-foreground">{label}</span><strong className="text-600">{value.toLocaleString()}</strong></span>
        </button>
      ))}
    </section>
    <div className="grid gap-400 lg:grid-cols-5">
      <section className="rounded-xl border border-border bg-card p-400 lg:col-span-3">
        <h2 className="text-400 font-semibold">Election Trajectory</h2>
        <p className="text-300 text-muted-foreground">Records at each source-reported processing stage; not cumulative.</p>
        <div className="relative mt-600 grid grid-cols-2 gap-300 sm:grid-cols-5">
          <div aria-hidden="true" className="absolute left-[10%] right-[10%] top-400 hidden border-t-2 border-primary sm:block" />
          {stages.map((stage) => {
            const records = elections.filter((election) => stage.values.includes(election.stage.toLowerCase()));
            return <div key={stage.label} className="relative text-center">
              <span className={`mx-auto flex h-800 w-800 items-center justify-center rounded-full ${stage.values.length ? 'bg-primary text-white' : 'border-2 border-slate bg-card text-slate'}`}><CheckCircle2 size={20} aria-hidden="true" /></span>
              <p className="mt-200 text-200 font-semibold">{stage.label}</p>
              {stage.values.length
                ? <button type="button" className="text-400 font-semibold text-primary" onClick={() => drillDown(stage.label, records)}>{records.length}</button>
                : <p className="text-200 text-muted-foreground">Not provided</p>}
            </div>;
          })}
        </div>
        <p className="mt-400 text-200 text-muted-foreground">Other stages, including waivers, rejections and exceptions, are not shown as completed checkpoints. An effective date alone does not confirm active coverage.</p>
      </section>
      <section className="rounded-xl border border-border bg-card p-400 lg:col-span-2">
        <div className="flex flex-wrap items-start justify-between gap-200">
          <div><h2 className="text-400 font-semibold">Records by Status</h2><p className="text-300 text-muted-foreground">Select a segment to open its elections.</p></div>
          <label className="text-200">View as
            <select value={viewAs} onChange={(event) => { const choice = choices.find((item) => item === event.target.value); if (choice) setViewAs(choice); }} className="ml-200 rounded-md border border-input bg-card p-200 text-300">
              {choices.map((choice) => <option key={choice}>{choice}</option>)}
            </select>
          </label>
        </div>
        <div className="mt-400 flex flex-wrap gap-200">
          {statuses.map((status) => <span key={status} className="flex items-center gap-100 text-200"><span className={`h-200 w-200 rounded-full ${statusBar(status)}`} />{status}</span>)}
        </div>
        <div className="mt-400 max-h-80 space-y-300 overflow-y-auto">
          {groups.map(([group, groupStatuses]) => <div key={group}>
            <p className="mb-100 truncate text-200 font-semibold" title={group}>{group}</p>
            <div className="flex min-h-600 overflow-hidden rounded-sm bg-muted">
              {[...groupStatuses.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([status, records]) =>
                <button key={status} type="button" aria-label={`${group}, ${status}: ${records.length} records`}
                  title={`${status}: ${records.length}`} onClick={() => drillDown(`${group} · ${status}`, records)}
                  style={{ width: `${records.length / maxGroup * 100}%` }}
                  className={`min-w-100 ${statusBar(status)} focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary`} />)}
            </div>
          </div>)}
          {!groups.length && <p className="text-300 text-muted-foreground">No elections match these filters.</p>}
        </div>
      </section>
    </div>
  </>;
}
