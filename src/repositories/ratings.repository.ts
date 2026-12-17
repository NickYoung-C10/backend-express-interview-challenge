import { Database } from "sqlite3";
import { get } from "../db/query";

export interface RatingSummary {
  average: number | null; // null when there are no ratings
  count: number;
}

export interface RatingsRepository {
  getSummary(movieId: number): Promise<RatingSummary>;
}

export const createRatingsRepository = (
  getDb: () => Promise<Database>
): RatingsRepository => ({
  async getSummary(movieId) {
    const row = await get<{ average: number | null; count: number }>(
      await getDb(),
      "SELECT AVG(rating) AS average, COUNT(*) AS count FROM ratings WHERE movieId = ?;",
      [movieId]
    );
    return { average: row?.average ?? null, count: row?.count ?? 0 };
  },
});
