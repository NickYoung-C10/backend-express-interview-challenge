import { Database, OPEN_READONLY } from "sqlite3";
import { config } from "../config";

// One read-only handle per database file, opened lazily on first use and
// reused for the lifetime of the process.
const handles = new Map<string, Promise<Database>>();

const openReadOnly = (path: string): Promise<Database> => {
  const existing = handles.get(path);
  if (existing) return existing;

  const opening = new Promise<Database>((resolve, reject) => {
    const db = new Database(path, OPEN_READONLY, (err: Error | null) => {
      if (err) {
        console.error(`Error opening database ${path}:`, err.message);
        reject(err);
        return;
      }
      resolve(db);
    });
  });

  // Don't cache a failed open, so a later call can retry.
  opening.catch(() => handles.delete(path));
  handles.set(path, opening);
  return opening;
};

export const getMoviesDB = (): Promise<Database> =>
  openReadOnly(config.moviesDbPath);

export const getRatingsDB = (): Promise<Database> =>
  openReadOnly(config.ratingsDbPath);

export const closeAllConnections = async (): Promise<void> => {
  const dbs = await Promise.allSettled(handles.values());
  handles.clear();
  for (const result of dbs) {
    if (result.status === "fulfilled") result.value.close();
  }
};
