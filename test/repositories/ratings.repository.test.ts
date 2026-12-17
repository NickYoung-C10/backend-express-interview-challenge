import { Database, OPEN_READONLY } from "sqlite3";
import { all } from "../../src/db/query";
import { createRatingsRepository } from "../../src/repositories/ratings.repository";

// Integration test against the real (read-only) model/ratings.db.
let db: Database;

beforeAll(async () => {
  db = await new Promise<Database>((resolve, reject) => {
    const handle = new Database("./model/ratings.db", OPEN_READONLY, (err) =>
      err ? reject(err) : resolve(handle)
    );
  });
});

afterAll((done) => {
  db.close(() => done());
});

describe("RatingsRepository (sqlite)", () => {
  it("summarises ratings for a movie", async () => {
    const rows = await all<{ rating: number }>(
      db,
      "SELECT rating FROM ratings WHERE movieId = 296"
    );
    const expectedAvg = rows.reduce((sum, r) => sum + r.rating, 0) / rows.length;

    const summary = await createRatingsRepository(async () => db).getSummary(296);

    expect(summary.count).toBe(rows.length);
    expect(summary.average).toBeCloseTo(expectedAvg, 10);
  });

  it("returns no average for an unrated movie", async () => {
    const summary = await createRatingsRepository(async () => db).getSummary(-1);
    expect(summary).toEqual({ average: null, count: 0 });
  });
});
