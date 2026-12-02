import { useEffect, useState } from 'react';
import { format, parseISO, differenceInCalendarDays } from 'date-fns';
import { addCycle, deleteCycle, getCycles, getSettings, saveSettings } from './db';
import { predict, getPhase } from './prediction';
import type { ContraceptionType, Cycle, Prediction } from './types';

const OPTIONS: { value: ContraceptionType; label: string }[] = [
  { value: 'none', label: 'No birth control' },
  { value: 'combined-pill', label: 'Combined pill' },
  { value: 'progestin-pill', label: 'Progestin-only pill' },
  { value: 'hormonal-iud', label: 'Hormonal IUD' },
  { value: 'implant', label: 'Implant' },
  { value: 'injection', label: 'Injection' },
  { value: 'ring', label: 'Vaginal ring' },
  { value: 'patch', label: 'Patch' },
  { value: 'copper-iud', label: 'Copper IUD' },
  { value: 'other', label: 'Other' },
];

const pretty = (iso: string) => format(parseISO(iso), 'EEE d MMM yyyy');
const short = (iso: string) => format(parseISO(iso), 'd MMM');

function daysFromNow(iso: string): string {
  const n = differenceInCalendarDays(parseISO(iso), new Date());
  if (n === 0) return 'today';
  if (n === 1) return 'tomorrow';
  if (n > 1) return `in ${n} days`;
  return `${Math.abs(n)} days ago`;
}

export default function App() {
  const [type, setType] = useState<ContraceptionType>('none');
  const [cycles, setCycles] = useState<Cycle[]>([]);
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [prediction, setPrediction] = useState<Prediction | null>(null);

  async function refresh() {
    const settings = await getSettings();
    const all = await getCycles();
    setType(settings.contraceptionType);
    setCycles(all);
    setPrediction(predict(all.map((c) => c.startDate), settings.contraceptionType));
  }

  useEffect(() => {
    refresh();
  }, []);

  async function onChangeType(newType: ContraceptionType) {
    await saveSettings({ contraceptionType: newType });
    refresh();
  }

  async function onAddPeriod() {
    if (!cycles.some((c) => c.startDate === date)) await addCycle(date);
    refresh();
  }

  async function onDelete(c: Cycle) {
    if (c.id === undefined) return;
    if (window.confirm(`Delete the entry for ${pretty(c.startDate)}?`)) {
      await deleteCycle(c.id);
      refresh();
    }
  }

  const phase = prediction ? getPhase(prediction, format(new Date(), 'yyyy-MM-dd')) : 'none';

  useEffect(() => {
  document.body.dataset.phase = phase;
}, [phase]);
  return (
    <main className="app">
      <h1>Cycle Tracker</h1>

      {phase !== 'none' && (
        <div className="phase-banner">
          {phase === 'ovulation'
          ? 'Today is your estimated ovulation day'
          : 'You are in your estimated fertile window'}
        </div>
      )}

      <label className="field">
        Birth control
        <select value={type} onChange={(e) => onChangeType(e.target.value as ContraceptionType)}>
          {OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </label>

      <h2>Log a period start</h2>
      <div className="row">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <button onClick={onAddPeriod}>Add</button>
      </div>

      <h2>Prediction</h2>
      {prediction && (
        <>
          <div className="card hero">
            <span className="label">Next period</span>
            {prediction.nextPeriodStart ? (
              <>
                <span className="big">{pretty(prediction.nextPeriodStart)}</span>
                <span className="sub">{daysFromNow(prediction.nextPeriodStart)}</span>
              </>
            ) : (
              <span className="muted">Not available</span>
            )}
            <span className={`badge ${prediction.confidence}`}>
              Confidence: {prediction.confidence}
            </span>
          </div>

          <div className="grid">
            <div className="card">
              <span className="label">Ovulation</span>
              {prediction.ovulationDate ? (
                <span className="value">{short(prediction.ovulationDate)}</span>
              ) : (
                <span className="muted">Not available</span>
              )}
            </div>
            <div className="card">
              <span className="label">Fertile window</span>
              {prediction.fertileWindow ? (
                <span className="value">
                  {short(prediction.fertileWindow.start)} – {short(prediction.fertileWindow.end)}
                </span>
              ) : (
                <span className="muted">Not available</span>
              )}
            </div>
          </div>

          {prediction.note && (
            <div className="note">
              <span className="note-icon">ℹ️</span>
              <p>{prediction.note}</p>
            </div>
          )}
        </>
      )}

      <h2>History</h2>
      {cycles.length === 0 ? (
        <p className="muted">No periods logged yet.</p>
      ) : (
        <ul className="history">
          {[...cycles].reverse().map((c) => (
            <li key={c.id}>
              <span>{pretty(c.startDate)}</span>
              <button className="delete-btn" onClick={() => onDelete(c)} aria-label="Delete entry">
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}