import { parseISO, differenceInDays, addDays, format } from 'date-fns';
import type { ContraceptionType, Prediction } from './types';

const toISO = (d: Date) => format(d, 'yyyy-MM-dd');

const NO_OVULATION_METHODS: ContraceptionType[] = ['combined-pill', 'ring', 'patch'];
const IRREGULAR_METHODS: ContraceptionType[] = ['progestin-pill', 'hormonal-iud', 'implant', 'injection'];

// Days between consecutive period starts, ignoring unrealistic values.
export function cycleLengths(startDates: string[]): number[] {
  const sorted = [...startDates].sort();
  const lengths: number[] = [];
  for (let i = 1; i < sorted.length; i++) {
    lengths.push(differenceInDays(parseISO(sorted[i]), parseISO(sorted[i - 1])));
  }
  return lengths.filter((l) => l >= 15 && l <= 60);
}

export function predict(startDates: string[], type: ContraceptionType): Prediction {
  const blank: Prediction = {
    nextPeriodStart: null,
    ovulationDate: null,
    fertileWindow: null,
    averageCycleLength: null,
    confidence: 'none',
  };

  // Ovulation is suppressed, so no cycle-based predictions at all.
  if (NO_OVULATION_METHODS.includes(type)) {
    return {
      ...blank,
      note: 'Bleeding on this method usually follows your pack or ring schedule, not a natural cycle. Cycle predictions are turned off.',
    };
  }

  if (startDates.length === 0) {
    return { ...blank, note: 'Log your first period to start getting predictions.' };
  }

  const sorted = [...startDates].sort();
  const lastStart = parseISO(sorted[sorted.length - 1]);
  const lengths = cycleLengths(sorted).slice(-6); // use the last 6 cycles
  const average = lengths.length
    ? Math.round(lengths.reduce((a, b) => a + b, 0) / lengths.length)
    : 28; // default until there is enough data
  const next = addDays(lastStart, average);

  // Hormonal methods that make bleeding irregular: rough estimate, no fertile window.
  if (IRREGULAR_METHODS.includes(type)) {
    return {
      ...blank,
      nextPeriodStart: toISO(next),
      averageCycleLength: average,
      confidence: 'low',
      note: 'Bleeding can be irregular or absent on this method, so this is only a rough estimate.',
    };
  }

  // 'none', 'copper-iud', 'other': natural cycle.
  const ovulation = addDays(next, -14);
  return {
    nextPeriodStart: toISO(next),
    ovulationDate: toISO(ovulation),
    fertileWindow: { start: toISO(addDays(ovulation, -5)), end: toISO(addDays(ovulation, 1)) },
    averageCycleLength: average,
    confidence: lengths.length >= 3 ? 'normal' : 'low',
    note: 'Predictions are estimates, not medical advice or contraception.',
  };
}

export type Phase = 'ovulation' | 'fertile' | 'none';

// Dates are "yyyy-MM-dd" text, so comparing them as strings works.
export function getPhase(p: Prediction, todayISO: string): Phase {
  if (p.ovulationDate === todayISO) return 'ovulation';
  if (p.fertileWindow && todayISO >= p.fertileWindow.start && todayISO <= p.fertileWindow.end) {
    return 'fertile';
  }
  return 'none';
}