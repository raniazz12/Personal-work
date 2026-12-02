import { describe, it, expect } from 'vitest';
import { predict, cycleLengths, getPhase } from './prediction';

const starts = ['2026-08-01', '2026-08-29', '2026-09-26', '2026-10-24']; // 28-day cycles

describe('cycleLengths', () => {
  it('computes days between period starts', () => {
    expect(cycleLengths(starts)).toEqual([28, 28, 28]);
  });
  it('ignores unrealistic gaps', () => {
    expect(cycleLengths(['2026-01-01', '2026-01-05'])).toEqual([]);
  });
});

describe('predict', () => {
  it('predicts the next period from the average', () => {
    const p = predict(starts, 'none');
    expect(p.nextPeriodStart).toBe('2026-11-21');
    expect(p.averageCycleLength).toBe(28);
    expect(p.confidence).toBe('normal');
  });

  it('puts ovulation 14 days before the next period', () => {
    expect(predict(starts, 'none').ovulationDate).toBe('2026-11-07');
  });

  it('has low confidence with one logged period', () => {
    const p = predict(['2026-10-24'], 'none');
    expect(p.confidence).toBe('low');
    expect(p.averageCycleLength).toBe(28);
  });

  it('returns nothing with no data', () => {
    expect(predict([], 'none').nextPeriodStart).toBeNull();
  });

  it('turns off predictions on the combined pill', () => {
    const p = predict(starts, 'combined-pill');
    expect(p.nextPeriodStart).toBeNull();
    expect(p.fertileWindow).toBeNull();
  });

  it('gives no fertile window on a hormonal IUD', () => {
    const p = predict(starts, 'hormonal-iud');
    expect(p.fertileWindow).toBeNull();
    expect(p.confidence).toBe('low');
  });

  it('keeps normal predictions with a copper IUD', () => {
    expect(predict(starts, 'copper-iud').fertileWindow).not.toBeNull();
  });
});

describe('getPhase', () => {
  const p = predict(starts, 'none'); // ovulation 2026-11-07, window 11-02 to 11-08
  it('detects ovulation day', () => expect(getPhase(p, '2026-11-07')).toBe('ovulation'));
  it('detects the fertile window', () => expect(getPhase(p, '2026-11-04')).toBe('fertile'));
  it('is none outside the window', () => expect(getPhase(p, '2026-11-15')).toBe('none'));
  it('is none when predictions are off', () => {
    expect(getPhase(predict(starts, 'combined-pill'), '2026-11-07')).toBe('none');
  });
});