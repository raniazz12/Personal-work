export type ContraceptionType =
  | 'none'
  | 'combined-pill'
  | 'progestin-pill'
  | 'hormonal-iud'
  | 'implant'
  | 'injection'
  | 'ring'
  | 'patch'
  | 'copper-iud'
  | 'other';

// Dates are stored as text like "2026-11-30" to avoid time zone bugs.
export interface Cycle {
  id?: number;
  startDate: string;
  endDate?: string;
}

export interface Settings {
  contraceptionType: ContraceptionType;
  contraceptionStartDate?: string;
}

export interface Prediction {
  nextPeriodStart: string | null;
  ovulationDate: string | null;
  fertileWindow: { start: string; end: string } | null;
  averageCycleLength: number | null;
  confidence: 'none' | 'low' | 'normal';
  note?: string;
}