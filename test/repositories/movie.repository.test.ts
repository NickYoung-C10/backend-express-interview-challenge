import { Database, OPEN_READONLY } from "sqlite3";
import { all } from "../../src/db/query";
import {
  createMovieRepository,
  MovieRepository,
} from "../../src/repositories/movie.repository";
import { MovieListRow } from "../../src/types/movie";

// Integration tests against the real (read-only) model/movies.db.
// Expected values come from filtering the whole table in JS, independently of
// the SQL under test.

let db: Database;
let repo: MovieRepository;
let allRows: MovieListRow[];

const genreNames = (row: MovieListRow): string[] =>
  JSON.parse(row.genres || "[]").map((g: { name: string }) => g.name);

beforeAll(async () => {
  db = await new Promise<Database>((resolve, reject) => {
    const handle = new Database("./model/movies.db", OPEN_READONLY, (err) =>
      err ? reject(err) : resolve(handle)
    );
  });
  repo = createMovieRepository(async () => db);
  allRows = await all<MovieListRow>(
    db,
    "SELECT movieId, imdbId, title, genres, releaseDate, budget FROM movies"
  );
});

afterAll((done) => {
  db.close(() => done());
});

describe("MovieRepository (sqlite)", () => {
  it("counts all movies without filters", async () => {
    await expect(repo.count({})).resolves.toBe(allRows.length);
  });

  it("filters by year", async () => {
    const expected = allRows.filter((r) => r.releaseDate?.startsWith("1999"));
    await expect(repo.count({ year: 1999 })).resolves.toBe(expected.length);

    const page = await repo.list({ year: 1999, order: "asc", limit: 50, offset: 0 });
    expect(page).toHaveLength(50);
    expect(page.every((r) => r.releaseDate!.startsWith("1999"))).toBe(true);
  });

  it("sorts by release date chronologically, and reverses for desc", async () => {
    const total = await repo.count({ year: 1999 });
    const asc = await repo.list({ year: 1999, order: "asc", limit: total, offset: 0 });
    const desc = await repo.list({ year: 1999, order: "desc", limit: total, offset: 0 });

    const dates = asc.map((r) => r.releaseDate!);
    expect(dates).toEqual([...dates].sort());
    expect(desc.map((r) => r.movieId)).toEqual(asc.map((r) => r.movieId).reverse());
  });

  it("puts unknown release dates last in both directions", async () => {
    const lastPageOffset = allRows.length - 5;
    for (const order of ["asc", "desc"] as const) {
      const tail = await repo.list({ order, limit: 5, offset: lastPageOffset });
      expect(tail.every((r) => !r.releaseDate)).toBe(true);
      const head = await repo.list({ order, limit: 5, offset: 0 });
      expect(head.every((r) => !!r.releaseDate)).toBe(true);
    }
  });

  it("filters by genre with an exact, case-insensitive name match", async () => {
    const expected = allRows.filter((r) => genreNames(r).includes("Science Fiction"));
    await expect(repo.count({ genre: "Science Fiction" })).resolves.toBe(expected.length);
    await expect(repo.count({ genre: "science fiction" })).resolves.toBe(expected.length);

    // Substrings don't match.
    await expect(repo.count({ genre: "Science" })).resolves.toBe(0);

    const page = await repo.list({ genre: "drama", order: "asc", limit: 50, offset: 0 });
    expect(page.every((r) => genreNames(r).includes("Drama"))).toBe(true);
  });

  it("combines year and genre", async () => {
    const expected = allRows.filter(
      (r) => r.releaseDate?.startsWith("1994") && genreNames(r).includes("Crime")
    );
    await expect(repo.count({ year: 1994, genre: "Crime" })).resolves.toBe(expected.length);
    expect(expected.length).toBeGreaterThan(0);
  });

  it("pages without overlap", async () => {
    const p1 = await repo.list({ order: "asc", limit: 50, offset: 0 });
    const p2 = await repo.list({ order: "asc", limit: 50, offset: 50 });
    const ids = new Set(p1.map((r) => r.movieId));
    expect(p2.some((r) => ids.has(r.movieId))).toBe(false);
  });

  it("finds a movie by id", async () => {
    const movie = await repo.findById(2);
    expect(movie?.title).toBe("Ariel");
    await expect(repo.findById(-1)).resolves.toBeUndefined();
  });
});
