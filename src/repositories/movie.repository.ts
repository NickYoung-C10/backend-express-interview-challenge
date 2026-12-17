import { Database } from "sqlite3";
import { all, get } from "../db/query";
import { MovieListRow, MovieRow } from "../types/movie";
import { SortOrder } from "../lib/query-params";

export interface MovieFilter {
  year?: number;
  genre?: string; // matched case-insensitively against genre names
}

export interface MovieListQuery extends MovieFilter {
  order: SortOrder; // by release date
  limit: number;
  offset: number;
}

export interface MovieRepository {
  list(query: MovieListQuery): Promise<MovieListRow[]>;
  count(filter: MovieFilter): Promise<number>;
  findById(movieId: number): Promise<MovieRow | undefined>;
}

const LIST_COLUMNS = "movieId, imdbId, title, genres, releaseDate, budget";

const buildWhere = ({ year, genre }: MovieFilter) => {
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (year !== undefined) {
    // ISO dates compare correctly as text; '' (unknown) never matches.
    clauses.push("releaseDate >= ? AND releaseDate < ?");
    params.push(`${year}-01-01`, `${year + 1}-01-01`);
  }

  if (genre !== undefined) {
    // Exact name match inside the JSON array, so "Drama" doesn't match
    // a hypothetical "Docudrama" the way LIKE would.
    clauses.push(
      `EXISTS (SELECT 1 FROM json_each(movies.genres)
               WHERE lower(json_extract(value, '$.name')) = lower(?))`
    );
    params.push(genre);
  }

  return {
    sql: clauses.length ? `WHERE ${clauses.join(" AND ")}` : "",
    params,
  };
};

// Unknown release dates sort last in both directions; movieId breaks ties so
// page boundaries are stable.
const orderBy = (order: SortOrder) => {
  const dir = order === "desc" ? "DESC" : "ASC";
  return `ORDER BY (releaseDate IS NULL OR releaseDate = '') ASC, releaseDate ${dir}, movieId ${dir}`;
};

export const createMovieRepository = (
  getDb: () => Promise<Database>
): MovieRepository => ({
  async list({ order, limit, offset, ...filter }) {
    const where = buildWhere(filter);
    return all<MovieListRow>(
      await getDb(),
      `SELECT ${LIST_COLUMNS} FROM movies ${where.sql} ${orderBy(order)} LIMIT ? OFFSET ?;`,
      [...where.params, limit, offset]
    );
  },

  async count(filter) {
    const where = buildWhere(filter);
    const row = await get<{ total: number }>(
      await getDb(),
      `SELECT COUNT(*) AS total FROM movies ${where.sql};`,
      where.params
    );
    return row?.total ?? 0;
  },

  async findById(movieId) {
    return get<MovieRow>(
      await getDb(),
      "SELECT * FROM movies WHERE movieId = ?;",
      [movieId]
    );
  },
});
