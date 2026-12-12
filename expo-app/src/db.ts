import type { SQLiteDatabase } from 'expo-sqlite';

// Local SQLite database, stored on the phone. Survives app restarts.
export type Period = 'week' | 'month' | 'year';
export type Series = { labels: string[]; values: number[]; caption: string };
export type DayRow = { day: string; count: number };

const DB_VERSION = 1;

export const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function daysAgo(n: number) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d;
}

/** Runs once when the database opens: creates tables and seeds demo data. */
export async function migrate(db: SQLiteDatabase) {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  if ((row?.user_version ?? 0) >= DB_VERSION) return;
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS visits (day TEXT PRIMARY KEY NOT NULL, count INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  `);
  await seed(db);
  await db.execAsync(`PRAGMA user_version = ${DB_VERSION}`);
}

/** Fills the last 365 days with reproducible fictional numbers. */
export async function seed(db: SQLiteDatabase) {
  let s = 4242;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM visits');
    for (let i = 364; i >= 0; i--) {
      const d = daysAgo(i);
      const weekend = d.getDay() === 0 || d.getDay() === 6 ? 0.7 : 1;
      const growth = 1 + (364 - i) / 900;
      await db.runAsync('INSERT INTO visits (day, count) VALUES (?, ?)', isoDay(d), Math.round(380 * weekend * growth * (0.75 + rnd() * 0.5)));
    }
  });
}

export async function addVisits(db: SQLiteDatabase, day: string, amount: number) {
  await db.runAsync(
    'INSERT INTO visits (day, count) VALUES (?, ?) ON CONFLICT(day) DO UPDATE SET count = MAX(0, count + excluded.count)',
    day,
    amount,
  );
}

export async function setDay(db: SQLiteDatabase, day: string, count: number) {
  await db.runAsync('INSERT OR REPLACE INTO visits (day, count) VALUES (?, ?)', day, count);
}

export async function deleteDay(db: SQLiteDatabase, day: string) {
  await db.runAsync('DELETE FROM visits WHERE day = ?', day);
}

export async function recentDays(db: SQLiteDatabase, n: number) {
  return db.getAllAsync<DayRow>('SELECT day, count FROM visits ORDER BY day DESC LIMIT ?', n);
}

export async function getSetting(db: SQLiteDatabase, key: string, fallback: string) {
  const r = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', key);
  return r?.value ?? fallback;
}

export async function setSetting(db: SQLiteDatabase, key: string, value: string) {
  await db.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', key, value);
}

const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTH_LETTERS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

/** Sums visits per bar for the chosen period, using SQL GROUP BY. */
export async function series(db: SQLiteDatabase, period: Period): Promise<Series> {
  if (period === 'week') {
    const from = isoDay(daysAgo(6));
    const rows = await db.getAllAsync<DayRow>('SELECT day, count FROM visits WHERE day >= ? ORDER BY day', from);
    const map = new Map(rows.map((r) => [r.day, r.count]));
    const days = [...Array(7)].map((_, i) => daysAgo(6 - i));
    return { labels: days.map((d) => DAY_LETTERS[d.getDay()]), values: days.map((d) => map.get(isoDay(d)) ?? 0), caption: 'last 7 days' };
  }
  if (period === 'month') {
    // 5 blocks of 7 days, oldest first
    const from = isoDay(daysAgo(34));
    const rows = await db.getAllAsync<{ bucket: number; total: number }>(
      `SELECT CAST((julianday(date('now','localtime')) - julianday(day)) / 7 AS INTEGER) AS bucket, SUM(count) AS total
       FROM visits WHERE day >= ? GROUP BY bucket`,
      from,
    );
    const map = new Map(rows.map((r) => [r.bucket, r.total]));
    return { labels: ['W1', 'W2', 'W3', 'W4', 'W5'], values: [4, 3, 2, 1, 0].map((b) => map.get(b) ?? 0), caption: 'last 5 weeks' };
  }
  const start = new Date();
  start.setDate(1);
  start.setMonth(start.getMonth() - 11);
  const rows = await db.getAllAsync<{ ym: string; total: number }>(
    "SELECT substr(day, 1, 7) AS ym, SUM(count) AS total FROM visits WHERE day >= ? GROUP BY ym ORDER BY ym",
    isoDay(start),
  );
  const map = new Map(rows.map((r) => [r.ym, r.total]));
  const months = [...Array(12)].map((_, i) => new Date(start.getFullYear(), start.getMonth() + i, 1));
  return {
    labels: months.map((d) => MONTH_LETTERS[d.getMonth()]),
    values: months.map((d) => map.get(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`) ?? 0),
    caption: 'last 12 months',
  };
}
