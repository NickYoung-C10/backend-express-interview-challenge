"use strict";

import {
  MovieFilter,
  MovieRepository,
} from "../repositories/movie.repository";
import {
  MovieDetails,
  MovieListItem,
  MovieListRow,
  MovieRow,
} from "../types/movie";
import { emptyToNull, formatBudget, parseJsonNames } from "../lib/formatters";
import { PageRequest, Paginated, paginate } from "../lib/pagination";
import { SortOrder } from "../lib/query-params";
import {
  RatedMovie,
  Rating,
  RatingsProvider,
} from "../providers/ratings/ratings-provider";

export interface ListMoviesQuery extends MovieFilter {
  order: SortOrder;
}

export const toMovieListItem = (row: MovieListRow): MovieListItem => ({
  movieId: row.movieId,
  imdbId: emptyToNull(row.imdbId),
  title: row.title,
  genres: parseJsonNames(row.genres),
  releaseDate: emptyToNull(row.releaseDate),
  budget: formatBudget(row.budget),
});

export const toMovieDetails = (
  row: MovieRow,
  ratings: Rating[]
): MovieDetails => ({
  movieId: row.movieId,
  imdbId: emptyToNull(row.imdbId),
  title: row.title,
  description: emptyToNull(row.overview),
  releaseDate: emptyToNull(row.releaseDate),
  budget: formatBudget(row.budget),
  runtime: row.runtime || null, // 0 means unknown
  genres: parseJsonNames(row.genres),
  originalLanguage: emptyToNull(row.language),
  productionCompanies: parseJsonNames(row.productionCompanies),
  ratings,
});

export interface MovieServiceDeps {
  movieRepository: MovieRepository;
  ratingsProviders: RatingsProvider[];
}

export const createMovieService = ({
  movieRepository,
  ratingsProviders,
}: MovieServiceDeps) => {
  // Query every source in parallel. A failing source is logged and left out;
  // it never fails the whole request.
  const collectRatings = async (movie: RatedMovie): Promise<Rating[]> => {
    const results = await Promise.allSettled(
      ratingsProviders.map((provider) => provider.getRating(movie))
    );
    return results.flatMap((result, i) => {
      if (result.status === "rejected") {
        console.warn(
          `Ratings provider "${ratingsProviders[i].name}" failed for movie ${movie.movieId}:`,
          result.reason
        );
        return [];
      }
      return result.value ? [result.value] : [];
    });
  };

  return {
    async listMovies(
      { order, ...filter }: ListMoviesQuery,
      page: PageRequest
    ): Promise<Paginated<MovieListItem>> {
      const [rows, total] = await Promise.all([
        movieRepository.list({
          ...filter,
          order,
          limit: page.pageSize,
          offset: page.offset,
        }),
        movieRepository.count(filter),
      ]);
      return paginate(rows.map(toMovieListItem), page, total);
    },

    async getMovieDetails(movieId: number): Promise<MovieDetails | null> {
      const row = await movieRepository.findById(movieId);
      if (!row) return null;

      const ratings = await collectRatings({
        movieId: row.movieId,
        imdbId: emptyToNull(row.imdbId),
      });
      return toMovieDetails(row, ratings);
    },
  };
};

export type MovieService = ReturnType<typeof createMovieService>;
