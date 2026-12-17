import { Rating } from "../providers/ratings/ratings-provider";

// Row shape of the `movies` table in model/movies.db.
export interface MovieRow {
  movieId: number;
  imdbId: string;
  title: string;
  overview: string | null;
  productionCompanies: string | null; // JSON: [{ name, id }]
  releaseDate: string | null; // YYYY-MM-DD, or '' when unknown
  budget: number | null; // whole USD, 0 when unknown
  revenue: number | null;
  runtime: number | null; // minutes
  language: string | null;
  genres: string | null; // JSON: [{ id, name }]
  status: string | null;
}

// Columns the list endpoints read.
export type MovieListRow = Pick<
  MovieRow,
  "movieId" | "imdbId" | "title" | "genres" | "releaseDate" | "budget"
>;

// API shape for list endpoints.
export interface MovieListItem {
  movieId: number;
  imdbId: string | null;
  title: string;
  genres: string[];
  releaseDate: string | null;
  budget: string | null; // USD, e.g. "$50,000,000"; null when unknown
}

// API shape for GET /movies/:id.
export interface MovieDetails {
  movieId: number;
  imdbId: string | null;
  title: string;
  description: string | null;
  releaseDate: string | null;
  budget: string | null; // USD; null when unknown
  runtime: number | null; // minutes
  genres: string[];
  originalLanguage: string | null;
  productionCompanies: string[];
  ratings: Rating[]; // one entry per source that has a rating
}
