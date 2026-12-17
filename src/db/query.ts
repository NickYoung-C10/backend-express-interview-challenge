import { Database } from "sqlite3";

// Promise wrappers over sqlite3's callback API.

export const all = <T>(
  db: Database,
  sql: string,
  params: unknown[] = []
): Promise<T[]> =>
  new Promise((resolve, reject) => {
    db.all(sql, params, (err: Error | null, rows: T[]) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });

export const get = <T>(
  db: Database,
  sql: string,
  params: unknown[] = []
): Promise<T | undefined> =>
  new Promise((resolve, reject) => {
    db.get(sql, params, (err: Error | null, row: T | undefined) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
