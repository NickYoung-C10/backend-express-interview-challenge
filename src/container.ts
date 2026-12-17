// Composition root: the only place that picks concrete implementations.
import { getMoviesDB, getRatingsDB } from "./db/connections";
import { createMovieRepository } from "./repositories/movie.repository";
import { createRatingsRepository } from "./repositories/ratings.repository";
import { createLocalRatingsProvider } from "./providers/ratings/local-ratings.provider";
import { createOmdbRatingsProvider } from "./providers/ratings/omdb-ratings.provider";
import { RatingsProvider } from "./providers/ratings/ratings-provider";
import { createMovieService } from "./services/movies";
import { createMoviesController } from "./controllers/movies.controller";
import { RouteControllers } from "./routes";
import { config } from "./config";

export const buildControllers = (): RouteControllers => {
  const movieRepository = createMovieRepository(getMoviesDB);
  const ratingsRepository = createRatingsRepository(getRatingsDB);

  const ratingsProviders: RatingsProvider[] = [
    createLocalRatingsProvider(ratingsRepository),
  ];
  if (config.omdb.apiKey) {
    ratingsProviders.push(createOmdbRatingsProvider(config.omdb));
  } else {
    console.warn("OMDB_API_KEY not set: Rotten Tomatoes ratings disabled");
  }

  const movieService = createMovieService({ movieRepository, ratingsProviders });

  return {
    movies: createMoviesController(movieService),
  };
};
