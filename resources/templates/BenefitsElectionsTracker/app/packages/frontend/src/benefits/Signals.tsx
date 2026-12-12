import { AlertTriangle } from 'lucide-react';
import type { Election } from '@rayfin-app/shared';
import { employeeName, formatDate, statusTone } from './model';

export function Signals({ elections, openElection }: { elections: Election[]; openElection: (election: Election) => void }) {
  const signals = elections.filter((election) => election.exception);
  return <section aria-labelledby="signals-title">
    <div className="mb-400 flex items-center gap-300"><AlertTriangle className="text-primary" aria-hidden="true" /><div>
      <h2 id="signals-title" className="text-500 font-semibold">Signal Center</h2>
      <p className="text-300 text-muted-foreground">Source-reported exceptions; resolution state is not supplied. Demo priority marks rejected records critical.</p>
    </div></div>
    <div className="rounded-xl border border-border bg-card p-400">
      <h3 className="text-300 font-semibold">Investigation Queue ({signals.length})</h3>
      <div className="mt-300 overflow-x-auto"><table className="w-full min-w-[720px] text-left text-200">
        <thead className="bg-muted"><tr>{['Issue', 'Employee', 'Coverage', 'Insurance Carrier', 'Effective Date', 'Severity', 'Action'].map((label) => <th scope="col" className="p-200" key={label}>{label}</th>)}</tr></thead>
        <tbody>{signals.map((election) => <tr key={election.id} className="border-t border-border">
          <td className="p-200 font-semibold">{election.exception}</td><td className="p-200">{employeeName(election.employeeId)}</td>
          <td className="p-200">{election.coverageType}</td><td className="p-200">{election.carrier || '—'}</td>
          <td className="p-200">{formatDate(election.effectiveDate)}</td>
          <td className="p-200"><span className={`rounded-full px-200 py-100 ${statusTone(election.status)}`}>{election.status === 'Rejected' ? 'Critical' : 'Attention'}</span></td>
          <td className="p-200"><button type="button" className="text-primary" aria-label={`View election for ${employeeName(election.employeeId)}, ${election.coverageType}`} onClick={() => openElection(election)}>View election</button></td>
        </tr>)}</tbody>
      </table></div>
      {!signals.length && <p className="py-400 text-300 text-muted-foreground">No source-reported exceptions match these filters.</p>}
    </div>
  </section>;
}
