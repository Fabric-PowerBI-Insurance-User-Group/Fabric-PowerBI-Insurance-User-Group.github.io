import { useMemo, useState } from 'react';
import { AlertTriangle, FileText, LayoutDashboard, Moon, ShieldAlert, Sun } from 'lucide-react';
import { filterElections, type Election, type ElectionFilters } from '@rayfin-app/shared';
import { Dashboard } from './benefits/Dashboard';
import { FilterChips, Navigator } from './benefits/Navigator';
import { Records } from './benefits/Records';
import { Signals } from './benefits/Signals';
import { dataset, emptyFilters } from './benefits/model';
import { useTheme } from './hooks/theme.context';

type View = 'command' | 'records' | 'signals';
type DrillDown = { title: string; ids: string[] };
const navigation = [
  { id: 'command', label: 'Command Center', Icon: LayoutDashboard },
  { id: 'records', label: 'Election Records', Icon: FileText },
  { id: 'signals', label: 'Signal Center', Icon: AlertTriangle },
] as const;

function App() {
  const [view, setView] = useState<View>('command');
  const [filters, setFilters] = useState<ElectionFilters>(emptyFilters);
  const [drillDown, setDrillDown] = useState<DrillDown | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { isDark, toggleTheme } = useTheme();
  const filtered = useMemo(() => filterElections(dataset.elections, filters), [filters]);
  const records = useMemo(() => {
    if (!drillDown) return filtered;
    const ids = new Set(drillDown.ids);
    return filtered.filter((election) => ids.has(election.id));
  }, [filtered, drillDown]);

  const navigate = (next: View) => {
    setView(next);
    setDrillDown(null);
    setSelectedId(null);
  };
  const openRecords = (title: string, elections: Election[]) => {
    setDrillDown({ title, ids: elections.map((election) => election.id) });
    setSelectedId(null);
    setView('records');
  };
  const openElection = (election: Election) => {
    setDrillDown(null);
    setSelectedId(election.id);
    setView('records');
  };

  return <div className="min-h-screen bg-background text-foreground">
    <header className="bg-navy text-white">
      <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center gap-400 px-400 py-300">
        <div className="flex items-center gap-300"><h1 className="text-500 font-bold">Mission Control</h1>
          <span className="border-l border-white/30 pl-300 text-200">Benefits Election Tracking</span></div>
        <nav aria-label="Main navigation" className="flex flex-wrap gap-100 md:ml-auto">
          {navigation.map(({ id, label, Icon }) => <button key={id} type="button" aria-current={view === id ? 'page' : undefined}
            onClick={() => navigate(id)} className={`flex items-center gap-200 rounded-md px-300 py-200 text-300 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${view === id ? 'bg-primary text-white' : 'hover:bg-white/10'}`}>
            <Icon aria-hidden="true" size={17} /> {label}</button>)}
        </nav>
        <span className="rounded-full bg-white/15 px-300 py-100 text-200">Synthetic demo data</span>
        <button type="button" onClick={toggleTheme} aria-label={isDark ? 'Use light theme' : 'Use dark theme'} className="rounded-md p-200 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white">
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>
    </header>
    <main className="mx-auto flex max-w-screen-2xl flex-col gap-400 p-400">
      <div role="status" className="flex items-start gap-300 rounded-lg border border-border bg-card p-300 text-300">
        <ShieldAlert className="shrink-0 text-primary" aria-hidden="true" size={20} />
        <p><strong>Synthetic preview only.</strong> Imports, persistent records, and owner-only authorization are not connected. Do not use real employee information.</p>
      </div>
      {view === 'command' && <Navigator filters={filters} onChange={setFilters} />}
      <FilterChips filters={filters} onChange={setFilters} />
      {view !== 'command' && <button type="button" onClick={() => setView('command')} className="self-start text-300 text-primary">Change filters</button>}
      {view === 'command' && <Dashboard elections={filtered} drillDown={openRecords} />}
      {view === 'records' && <Records key={JSON.stringify([filters, drillDown?.title, selectedId])} elections={records} initialSelection={selectedId} scope={drillDown?.title ?? null} clearScope={() => setDrillDown(null)} />}
      {view === 'signals' && <Signals elections={filtered} openElection={openElection} />}
    </main>
  </div>;
}

export default App;
