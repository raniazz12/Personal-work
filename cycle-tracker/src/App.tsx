import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { addCycle, getSettings, getStartDates, saveSettings } from './db';
import { predict } from './prediction';
import type { ContraceptionType, Prediction } from './types';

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

export default function App() {
  const [type, setType] = useState<ContraceptionType>('none');
  const [starts, setStarts] = useState<string[]>([]);
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [prediction, setPrediction] = useState<Prediction | null>(null);

  async function refresh() {
    const settings = await getSettings();
    const dates = await getStartDates();
    setType(settings.contraceptionType);
    setStarts(dates);
    setPrediction(predict(dates, settings.contraceptionType));
  }

  useEffect(() => {
    refresh();
  }, []);

  async function onChangeType(newType: ContraceptionType) {
    await saveSettings({ contraceptionType: newType });
    refresh();
  }

  async function onAddPeriod() {
    if (!starts.includes(date)) await addCycle(date);
    refresh();
  }

  return (
    <main style={{ maxWidth: 480, margin: '0 auto', padding: 16, fontFamily: 'system-ui' }}>
      <h1>Cycle Tracker</h1>

      <label>
        Birth control:{' '}
        <select value={type} onChange={(e) => onChangeType(e.target.value as ContraceptionType)}>
          {OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </label>

      <h2>Log a period start</h2>
      <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />{' '}
      <button onClick={onAddPeriod}>Add</button>

      <h2>Prediction</h2>
      {prediction && (
        <div>
          <p>Next period: {prediction.nextPeriodStart ?? '—'}</p>
          <p>Ovulation: {prediction.ovulationDate ?? '—'}</p>
          <p>
            Fertile window:{' '}
            {prediction.fertileWindow
              ? `${prediction.fertileWindow.start} to ${prediction.fertileWindow.end}`
              : '—'}
          </p>
          <p>Confidence: {prediction.confidence}</p>
          {prediction.note && <p><em>{prediction.note}</em></p>}
        </div>
      )}

      <h2>History</h2>
      <ul>
        {[...starts].reverse().map((s) => <li key={s}>{s}</li>)}
      </ul>
    </main>
  );
}