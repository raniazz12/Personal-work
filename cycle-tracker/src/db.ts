import Dexie, { type Table } from 'dexie';
import type { Cycle, Settings } from './types';

class CycleDB extends Dexie {
  cycles!: Table<Cycle, number>;
  settings!: Table<Settings & { id: number }, number>;

  constructor() {
    super('cycle-tracker');
    this.version(1).stores({
      cycles: '++id, startDate',
      settings: 'id',
    });
  }
}

export const db = new CycleDB();

const DEFAULT_SETTINGS: Settings = { contraceptionType: 'none' };

export async function getSettings(): Promise<Settings> {
  const row = await db.settings.get(1);
  return row ?? DEFAULT_SETTINGS;
}

export async function saveSettings(settings: Settings): Promise<void> {
  await db.settings.put({ ...settings, id: 1 });
}

export async function addCycle(startDate: string): Promise<void> {
  await db.cycles.add({ startDate });
}

export async function deleteCycle(id: number): Promise<void> {
  await db.cycles.delete(id);
}

export async function getStartDates(): Promise<string[]> {
  const all = await db.cycles.orderBy('startDate').toArray();
  return all.map((c) => c.startDate);
}

export async function deleteAllData(): Promise<void> {
  await db.cycles.clear();
  await db.settings.clear();
}

export async function getCycles(): Promise<Cycle[]> {
  return db.cycles.orderBy('startDate').toArray();
}